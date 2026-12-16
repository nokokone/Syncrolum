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
import { captureRouteError } from '@/lib/server/sentry';
import { emitMetric } from '@/lib/server/metrics';
import { verifyStripeSignature, planFromPriceId } from '@/lib/syncrolum/billing/stripe-client';
import {
  planFromAgencyBillingSlug,
  PLAN_GRANTING_STATUSES,
  subAccountQuotaFor,
  toDbPlan,
} from '@/lib/plans/entitlements';
import {
  processOrderPaymentSuccess,
  processOrderPaymentFailure,
} from '@/lib/syncrolum/payments/orders';
import { Prisma } from '@prisma/client';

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
  /** Horodatage Unix (secondes) de création de l'événement côté Stripe. */
  created?: number;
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
      return 'PAST_DUE';
    // Relances Stripe épuisées : statut à part, qui ne donne plus de droits
    // (contrairement à PAST_DUE, période de grâce pendant les relances).
    case 'unpaid':
      return 'UNPAID';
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
  eventCreatedAt: Date | null,
): Promise<void> {
  const orgId = sub.metadata?.organizationId;
  if (!orgId) {
    log.warn('stripe.webhook.sub_without_org', { subId: sub.id });
    return;
  }
  const priceId = sub.items?.data?.[0]?.price?.id;
  const planDef = priceId ? planFromPriceId(priceId) : null;
  const plan = planDef?.slug ?? 'AGENCY_STARTER';
  const status = statusMap(sub.status);
  // Source unique de vérité : le palier de la matrice d'entitlements
  // donne les droits ET le quota de sous-comptes (héritage cumulatif
  // Starter ⊂ Growth ⊂ Scale). Aucun quota n'est recopié ailleurs.
  const tier = planFromAgencyBillingSlug(plan) ?? 'starter';
  const quota = subAccountQuotaFor(tier);
  // Un abonnement résilié ramène l'organisation au socle Starter.
  const effectiveTier = PLAN_GRANTING_STATUSES.has(status) ? tier : 'starter';

  // Un ancien abonnement remplacé par un nouveau encore valide : sa
  // résiliation (ou son impayé) ne doit pas écraser le nouveau ni ramener
  // l'organisation en Starter.
  const existing = await tx.agencySubscription.findUnique({
    where: { organizationId: orgId },
    select: { stripeSubscriptionId: true, status: true, lastStripeEventAt: true },
  });
  const sameSubscription = existing?.stripeSubscriptionId === sub.id;

  // Stripe ne garantit pas l'ordre des webhooks et peut rejouer un vieil
  // événement. Pour le même abonnement :
  //  1. un abonnement résilié ne revit jamais (Stripe ne réactive pas un
  //     abonnement `canceled`) ;
  //  2. un événement plus ancien que le dernier appliqué est ignoré.
  if (sameSubscription && existing?.status === 'CANCELLED' && status !== 'CANCELLED') {
    log.info('stripe.webhook.cancelled_subscription_not_revived', { subId: sub.id, status });
    return;
  }
  if (
    sameSubscription &&
    eventCreatedAt &&
    existing?.lastStripeEventAt &&
    eventCreatedAt.getTime() < existing.lastStripeEventAt.getTime()
  ) {
    log.info('stripe.webhook.out_of_order_event_ignored', {
      subId: sub.id,
      eventCreatedAt: eventCreatedAt.toISOString(),
      lastStripeEventAt: existing.lastStripeEventAt.toISOString(),
    });
    return;
  }
  if (
    existing?.stripeSubscriptionId &&
    existing.stripeSubscriptionId !== sub.id &&
    PLAN_GRANTING_STATUSES.has(existing.status) &&
    !PLAN_GRANTING_STATUSES.has(status)
  ) {
    log.info('stripe.webhook.stale_subscription_ignored', {
      subId: sub.id,
      currentSubId: existing.stripeSubscriptionId,
      status,
    });
    return;
  }

  await tx.agencySubscription.upsert({
    where: { organizationId: orgId },
    create: {
      organizationId: orgId,
      stripeCustomerId: sub.customer,
      stripeSubscriptionId: sub.id,
      plan,
      status,
      subAccountQuota: quota,
      renewalAt: toDate(sub.current_period_end),
      trialEndsAt: toDate(sub.trial_end),
      cancelledAt: sub.cancel_at_period_end ? toDate(sub.canceled_at) : null,
      lastStripeEventAt: eventCreatedAt,
    },
    update: {
      stripeCustomerId: sub.customer,
      stripeSubscriptionId: sub.id,
      plan,
      status,
      subAccountQuota: quota,
      renewalAt: toDate(sub.current_period_end),
      trialEndsAt: toDate(sub.trial_end),
      cancelledAt: sub.cancel_at_period_end ? toDate(sub.canceled_at) : null,
      ...(eventCreatedAt ? { lastStripeEventAt: eventCreatedAt } : {}),
    },
  });

  // Applique le palier à l'organisation dans la même transaction :
  // c'est `Organization.plan` que lisent les contrôles de droits.
  await tx.organization.updateMany({
    where: { id: orgId },
    data: { plan: toDbPlan(effectiveTier), billingStatus: status },
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    // 1. Read raw body for HMAC integrity. NEVER call req.json() first.
    const rawBuf = Buffer.from(await req.arrayBuffer());
    const sigHeader = req.headers.get('stripe-signature');
    if (!sigHeader) {
      log.warn('stripe.webhook.missing_signature');
      return NextResponse.json({ error: 'Signature manquante' }, { status: 401 });
    }
    const verified = verifyStripeSignature(rawBuf, sigHeader);
    if (!verified.ok) {
      log.warn('stripe.webhook.verify_failed', { error: verified.error });
      return NextResponse.json(
        { error: 'Signature invalide', reason: verified.error },
        { status: 401 },
      );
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
              const sessionObj = obj as {
                id?: string;
                metadata?: { orderId?: string; organizationId?: string };
                client_reference_id?: string;
                amount_total?: number | null;
                currency?: string | null;
                payment_status?: string | null;
              };
              const orderId = sessionObj?.metadata?.orderId || sessionObj?.client_reference_id;
              if (orderId && sessionObj.payment_status && sessionObj.payment_status !== 'paid') {
                // Paiement différé : la session est terminée mais l'argent
                // n'est pas encore reçu. La commande reste en attente.
                log.info('stripe.webhook.checkout_not_paid_yet', {
                  orderId,
                  paymentStatus: sessionObj.payment_status,
                });
              } else if (orderId) {
                log.info('stripe.webhook.sub_account_order_paid', {
                  orderId,
                  sessionId: sessionObj.id,
                });
                await processOrderPaymentSuccess(tx, {
                  orderId,
                  gatewayRef: sessionObj.id,
                  paymentMethod: 'CARD',
                  amountPaid: sessionObj.amount_total ?? null,
                  currencyPaid: sessionObj.currency ?? null,
                });
              } else {
                log.info('stripe.webhook.checkout_completed', { eventId: event.id });
              }
              break;
            }
            case 'payment_intent.succeeded': {
              const piObj = obj as {
                id?: string;
                metadata?: { orderId?: string };
                amount_received?: number | null;
                currency?: string | null;
              };
              if (piObj?.metadata?.orderId) {
                await processOrderPaymentSuccess(tx, {
                  orderId: piObj.metadata.orderId,
                  gatewayRef: piObj.id,
                  paymentMethod: 'CARD',
                  amountPaid: piObj.amount_received ?? null,
                  currencyPaid: piObj.currency ?? null,
                });
              }
              break;
            }
            case 'payment_intent.payment_failed': {
              const piObj = obj as {
                id?: string;
                metadata?: { orderId?: string };
                last_payment_error?: { message?: string };
              };
              if (piObj?.metadata?.orderId) {
                await processOrderPaymentFailure(tx, {
                  orderId: piObj.metadata.orderId,
                  gatewayRef: piObj.id,
                  errorMessage: piObj.last_payment_error?.message ?? 'Payment failed',
                });
              }
              break;
            }
            case 'customer.subscription.created':
            case 'customer.subscription.updated':
            case 'customer.subscription.deleted': {
              await applySubscription(
                tx,
                obj as StripeSubscription,
                typeof event.created === 'number' ? new Date(event.created * 1000) : null,
              );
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
                // Ne touche qu'un abonnement encore en essai ou actif : un
                // statut UNPAID ou CANCELLED déjà posé ne doit pas remonter.
                const current = await tx.agencySubscription.findUnique({
                  where: { stripeSubscriptionId: inv.subscription },
                  select: { organizationId: true, status: true },
                });
                if (current && (current.status === 'TRIALING' || current.status === 'ACTIVE')) {
                  await tx.agencySubscription.updateMany({
                    where: { stripeSubscriptionId: inv.subscription },
                    data: { status: 'PAST_DUE' },
                  });
                  // Garde Organization.billingStatus aligné sur l'abonnement.
                  await tx.organization.updateMany({
                    where: { id: current.organizationId },
                    data: { billingStatus: 'PAST_DUE' },
                  });
                }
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
      // P-01 / P-02: P2002 = duplicate constraint violation (replay collision) → acknowledge success.
      if (
        (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') ||
        (err as { code?: string })?.code === 'P2002'
      ) {
        log.info('stripe.webhook.replay', { eventId: event.id, type: event.type });
        return NextResponse.json({ ok: true, replay: true });
      }
      const msg = err instanceof Error ? err.message : String(err);
      log.error('stripe.webhook.processing_failed', { eventId: event.id, error: msg });
      captureRouteError(err, {
        route: 'POST /api/webhooks/stripe',
        provider: 'stripe',
        eventId: event.id,
        eventType: event.type,
      });
      return NextResponse.json({ error: 'PROCESSING_FAILED' }, { status: 500 });
    }

    // V5 §F-S7 — webhook outcome metric.
    emitMetric('webhook.verified', 1, { provider: 'stripe', eventType: event.type });
    return NextResponse.json({ ok: true });
  });
}
