/**
 * POST /api/webhooks/stripe/connect — Stripe Connect Webhook Consumer.
 *
 * Listens for payment events on connected sub-accounts (tenants):
 *   - payment_intent.succeeded
 *   - checkout.session.completed
 *   - payment_intent.payment_failed
 *
 * Invariants honored:
 *   - runtime = 'nodejs' + dynamic = 'force-dynamic'
 *   - Raw body read via arrayBuffer before any parse (HMAC integrity)
 *   - Idempotency via WebhookLog @@unique([externalId, eventType]) in a Serializable tx
 *   - Atomically transitions Transaction to SUCCESS / Order to PAID / Contact to CUSTOMER
 *   - Wakes up the DAG Workflows engine via fireAutomations('ORDER_COMPLETED')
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
import { verifyStripeSignature } from '@/lib/syncrolum/billing/stripe-client';
import {
  processOrderPaymentSuccess,
  processOrderPaymentFailure,
} from '@/lib/syncrolum/payments/orders';
import type { Prisma } from '@prisma/client';

type StripeWebhookEvent = {
  id: string;
  type: string;
  data?: {
    object?: {
      id?: string;
      metadata?: Record<string, string>;
      client_reference_id?: string;
      payment_intent?: string;
      last_payment_error?: { message?: string };
      amount_total?: number | null;
      payment_status?: string | null;
      amount_received?: number | null;
      currency?: string | null;
    };
  };
};

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    // 1. Read raw body for HMAC integrity. NEVER call req.json() first.
    const rawBuf = Buffer.from(await req.arrayBuffer());
    const sigHeader = req.headers.get('stripe-signature');

    // Verification uses STRIPE_CONNECT_WEBHOOK_SECRET, falling back to STRIPE_WEBHOOK_SECRET
    const connectSecret =
      process.env.STRIPE_CONNECT_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;

    const allowBypass =
      process.env.SMOKE_BYPASS_WEBHOOK_VERIFY === '1' && process.env.NODE_ENV !== 'production';

    if (!allowBypass) {
      if (!connectSecret) {
        log.error('stripe.connect.webhook.secret_missing', {});
        return NextResponse.json({ error: 'STRIPE_WEBHOOK_SECRET_NOT_SET' }, { status: 500 });
      }

      // Secret passé explicitement : plus d'échange de process.env.
      const verified = verifyStripeSignature(rawBuf, sigHeader, 300, connectSecret);

      if (!verified.ok) {
        log.warn('stripe.connect.webhook.verify_failed', { error: verified.error });
        return NextResponse.json({ error: 'INVALID_SIGNATURE' }, { status: 401 });
      }
    }

    // 2. Parse payload safely
    let event: StripeWebhookEvent;
    try {
      event = JSON.parse(rawBuf.toString('utf8')) as StripeWebhookEvent;
    } catch {
      return NextResponse.json({ error: 'INVALID_PAYLOAD' }, { status: 400 });
    }

    if (!event.id || !event.type) {
      return NextResponse.json({ error: 'MALFORMED_EVENT' }, { status: 400 });
    }

    // 3. Idempotent dispatch in a Serializable transaction
    try {
      await prisma.$transaction(
        async (tx) => {
          // Dedup via WebhookLog unique(externalId, eventType)
          await tx.webhookLog.create({
            data: {
              provider: 'stripe-connect',
              externalId: event.id,
              eventType: event.type,
              payload: event as unknown as Prisma.InputJsonValue,
              processedAt: new Date(),
            },
          });

          const obj = event.data?.object;
          const gatewayRef = obj?.id;
          const orderId = obj?.metadata?.orderId || obj?.client_reference_id;

          switch (event.type) {
            case 'payment_intent.succeeded': {
              log.info('stripe.connect.payment_intent_succeeded', {
                gatewayRef,
                orderId,
                eventId: event.id,
              });
              await processOrderPaymentSuccess(tx, {
                orderId: orderId ?? undefined,
                gatewayRef: gatewayRef ?? undefined,
                paymentMethod: 'CARD',
                amountPaid: obj?.amount_received ?? null,
                currencyPaid: obj?.currency ?? null,
                refuseWalletTopup: true,
              });
              break;
            }

            case 'checkout.session.completed': {
              const pi = obj?.payment_intent;
              log.info('stripe.connect.checkout_completed', {
                gatewayRef: pi || gatewayRef,
                orderId,
                eventId: event.id,
              });
              // Paiement différé (virement, etc.) : la session est terminée
              // mais l'argent n'est pas encore reçu.
              if (obj?.payment_status && obj.payment_status !== 'paid') {
                log.info('stripe.connect.checkout_not_paid_yet', {
                  orderId,
                  paymentStatus: obj.payment_status,
                });
                break;
              }
              await processOrderPaymentSuccess(tx, {
                orderId: orderId ?? undefined,
                gatewayRef: (pi || gatewayRef) ?? undefined,
                paymentMethod: 'CARD',
                amountPaid: obj?.amount_total ?? null,
                currencyPaid: obj?.currency ?? null,
                refuseWalletTopup: true,
              });
              break;
            }

            case 'payment_intent.payment_failed': {
              log.warn('stripe.connect.payment_intent_failed', {
                gatewayRef,
                orderId,
                eventId: event.id,
              });
              await processOrderPaymentFailure(tx, {
                orderId: orderId ?? undefined,
                gatewayRef: gatewayRef ?? undefined,
                errorMessage: obj?.last_payment_error?.message ?? 'Payment failed on Stripe',
              });
              break;
            }

            default:
              log.info('stripe.connect.ignored_event', { eventType: event.type });
          }
        },
        { isolationLevel: 'Serializable' },
      );
    } catch (err) {
      // P2002 = duplicate event (replay) -> acknowledge success
      if ((err as { code?: string }).code === 'P2002') {
        log.info('stripe.connect.replay', { eventId: event.id, type: event.type });
        return NextResponse.json({ ok: true, replay: true });
      }
      const msg = err instanceof Error ? err.message : String(err);
      log.error('stripe.connect.processing_failed', { eventId: event.id, error: msg });
      captureRouteError(err, {
        route: 'POST /api/webhooks/stripe/connect',
        provider: 'stripe',
        eventId: event.id,
        eventType: event.type,
      });
      return NextResponse.json({ error: 'PROCESSING_FAILED' }, { status: 500 });
    }

    // V5 §F-S7 — webhook outcome metric.
    emitMetric('webhook.verified', 1, { provider: 'stripe-connect', eventType: event.type });
    return NextResponse.json({ ok: true });
  });
}
