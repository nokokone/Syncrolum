/**
 * POST /api/webhooks/stripe — Agency billing webhook consumer.
 *
 * Honors the CLAUDE.md invariants:
 *   - runtime = 'nodejs' + dynamic = 'force-dynamic'
 *   - Raw body is read via arrayBuffer BEFORE any JSON parse (HMAC integrity).
 *   - Idempotency via WebhookLog @@unique([externalId, eventType]) in a
 *     Serializable transaction — a replay returns 200 after the dedup catch.
 *
 * We intentionally do NOT reuse the `createWebhookHandler` factory used by
 * Bictorys: that factory is Order-shaped (onPaid/onFailed/onRefunded) and
 * Stripe here operates on Subscriptions, not Orders. The flow is small
 * enough to inline safely.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import {
  verifyStripeSignature,
  planFromPriceId,
  AGENCY_PLANS,
} from '@/lib/syncrolum/billing/stripe-client';
import type { Prisma } from '@prisma/client';

type StripeSubscription = {
  id: string;
  customer: string;
  status: string;
  current_period_end?: number;
  cancel_at_period_end?: boolean;
  canceled_at?: number | null;
  trial_end?: number | null;
  items?: {
    data?: Array<{ price?: { id?: string } }>;
  };
  metadata?: { organizationId?: string };
};

type StripeEvent = {
  id: string;
  type: string;
  data?: { object?: unknown };
};

function toDate(unix?: number | null): Date | null {
  return unix ? new Date(unix * 1000) : null;
}

function statusMap(stripeStatus: string): string {
  switch (stripeStatus) {
    case 'trialing':
      return 'TRIALING';
    case 'active':
      return 'ACTIVE';
    case 'past_due':
    case 'unpaid':
      return 'PAST_DUE';
    case 'canceled':
    case 'incomplete_expired':
      return 'CANCELLED';
    default:
      return stripeStatus.toUpperCase();
  }
}

/** Upsert AgencySubscription row from a subscription event payload. */
async function applySubscription(
  tx: Prisma.TransactionClient,
  sub: StripeSubscription,
): Promise<void> {
  const orgId = sub.metadata?.organizationId;
  if (!orgId) {
    log.warn('stripe.webhook.sub_without_org', { subId: sub.id });
    return;
  }
  const priceId = sub.items?.data?.[0]?.price?.id;
  const planDef = priceId ? planFromPriceId(priceId) : null;
  const plan = planDef?.slug ?? 'AGENCY_STARTER';
  const quota = planDef?.subAccountQuota ?? AGENCY_PLANS[0]!.subAccountQuota;

  await tx.agencySubscription.upsert({
    where: { organizationId: orgId },
    create: {
      organizationId: orgId,
      stripeCustomerId: sub.customer,
      stripeSubscriptionId: sub.id,
      plan,
      status: statusMap(sub.status),
      subAccountQuota: quota,
      renewalAt: toDate(sub.current_period_end),
      trialEndsAt: toDate(sub.trial_end),
      cancelledAt: sub.cancel_at_period_end ? toDate(sub.canceled_at) : null,
    },
    update: {
      stripeCustomerId: sub.customer,
      stripeSubscriptionId: sub.id,
      plan,
      status: statusMap(sub.status),
      subAccountQuota: quota,
      renewalAt: toDate(sub.current_period_end),
      trialEndsAt: toDate(sub.trial_end),
      cancelledAt: sub.cancel_at_period_end ? toDate(sub.canceled_at) : null,
    },
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    // 1. Read raw body for HMAC integrity. NEVER call req.json() first.
    const rawBuf = Buffer.from(await req.arrayBuffer());
    const sigHeader = req.headers.get('stripe-signature');
    const verified = verifyStripeSignature(rawBuf, sigHeader);
    if (!verified.ok) {
      log.warn('stripe.webhook.verify_failed', { error: verified.error });
      return NextResponse.json({ error: 'INVALID_SIGNATURE' }, { status: 400 });
    }

    // 2. Parse (safe now that HMAC is verified).
    let event: StripeEvent;
    try {
      event = JSON.parse(rawBuf.toString('utf8')) as StripeEvent;
    } catch {
      return NextResponse.json({ error: 'INVALID_PAYLOAD' }, { status: 400 });
    }
    if (!event.id || !event.type) {
      return NextResponse.json({ error: 'MALFORMED_EVENT' }, { status: 400 });
    }

    // 3. Idempotent dispatch in a Serializable tx.
    try {
      await prisma.$transaction(
        async (tx) => {
          // Dedup via WebhookLog's unique(externalId, eventType) index.
          await tx.webhookLog.create({
            data: {
              provider: 'stripe',
              externalId: event.id,
              eventType: event.type,
              payload: event as unknown as Prisma.InputJsonValue,
              processedAt: new Date(),
            },
          });

          const obj = event.data?.object;
          switch (event.type) {
            case 'checkout.session.completed': {
              // Session is complete — Stripe has created a subscription that
              // the subsequent customer.subscription.created event will carry.
              // Nothing to do here: wait for the subscription event.
              log.info('stripe.webhook.checkout_completed', { eventId: event.id });
              break;
            }
            case 'customer.subscription.created':
            case 'customer.subscription.updated':
            case 'customer.subscription.deleted': {
              await applySubscription(tx, obj as StripeSubscription);
              break;
            }
            case 'invoice.paid': {
              // Payment succeeded — the subscription event above already
              // refreshed the renewalAt. Just log for observability.
              log.info('stripe.webhook.invoice_paid', { eventId: event.id });
              break;
            }
            case 'invoice.payment_failed': {
              const inv = obj as { subscription?: string };
              if (inv.subscription) {
                await tx.agencySubscription.updateMany({
                  where: { stripeSubscriptionId: inv.subscription },
                  data: { status: 'PAST_DUE' },
                });
              }
              break;
            }
            default:
              log.info('stripe.webhook.ignored', { eventType: event.type });
          }
        },
        { isolationLevel: 'Serializable' },
      );
    } catch (err) {
      // P2002 = duplicate (replay) → acknowledge success.
      if ((err as { code?: string }).code === 'P2002') {
        log.info('stripe.webhook.replay', { eventId: event.id, type: event.type });
        return NextResponse.json({ ok: true, replay: true });
      }
      const msg = err instanceof Error ? err.message : String(err);
      log.error('stripe.webhook.processing_failed', { eventId: event.id, error: msg });
      return NextResponse.json({ error: 'PROCESSING_FAILED' }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  });
}
