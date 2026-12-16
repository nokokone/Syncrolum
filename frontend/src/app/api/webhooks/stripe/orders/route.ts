/**
 * POST /api/webhooks/stripe/orders — Stripe Order-payment webhook.
 *
 * This is the Order-flow sibling of `/api/webhooks/stripe/route.ts` (the
 * latter stays inline because it processes agency subscriptions, not
 * Orders). Configure this endpoint in the Stripe dashboard with the
 * events:
 *
 *   - checkout.session.completed   → onPaid
 *   - payment_intent.succeeded     → onPaid (idempotent with the above)
 *   - charge.succeeded             → onPaid
 *   - charge.refunded              → onRefunded
 *   - refund.created               → onRefunded
 *   - payment_intent.payment_failed → onFailed
 *   - charge.failed                → onFailed
 *   - checkout.session.expired     → onFailed
 *
 * Thin shim over the PROTECTED factory at `lib/server/webhook/handler.ts`.
 * The factory handles raw-body read + HMAC verify + Serializable tx +
 * WebhookLog upsert + dedup + dispatch + processedAt write-back. This
 * file only wires:
 *
 *   - the Stripe-specific `WebhookProvider` (HMAC `stripe-signature` scheme)
 *   - per-event handlers that update Order rows and emit outbox events
 *
 * Reconciliation strategy (same as saspay / bictorys):
 *   1. Primary key = Checkout `client_reference_id` (our Order.id passed
 *      as `externalRef` at charge time via `payments/stripe.ts::charge()`).
 *   2. Fallback key = `providerChargeId` (Checkout Session `cs_*` set on
 *      the Order row at charge time) when the ref is missing, OR the
 *      PaymentIntent id (`pi_*`) that charge.succeeded / refund events
 *      carry even when they don't echo the merchant ref.
 *   3. If neither resolves, THROW so Stripe retries later.
 *
 * Note on the Checkout → PaymentIntent swap: when
 * `checkout.session.completed` arrives, we also persist the PaymentIntent
 * id onto `Order.providerChargeId` so a later `charge.refunded` (which
 * only carries `pi_*`) still resolves the same Order row. The initial
 * `cs_*` id is also kept on the row until the swap (paymentUrl reuse).
 *
 * CLAUDE.md invariants honored:
 *   - runtime = 'nodejs'
 *   - dynamic = 'force-dynamic'
 *   - This file NEVER touches the request body — factory reads the raw
 *     bytes for byte-identical HMAC verification.
 *   - Side-effects go through `enqueueOutbox(tx, ...)` INSIDE the
 *     factory's Serializable transaction (never via post-commit closures).
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import 'server-only';
import { createWebhookHandler } from '@/lib/server/webhook/handler';
import { stripeWebhookProvider } from '@/lib/server/webhook/stripe';
import type { StripeWebhookPayload } from '@/lib/server/payments/stripe';
import { enqueueOutbox } from '@/lib/server/outbox';
import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';
import {
  creditAffiliateOnPaid,
  cancelAffiliateOnRefund,
} from '@/lib/syncrolum/affiliates/commissions';
import {
  paidAmountCoversOrder,
  processOrderPaymentSuccess,
  processOrderPaymentFailure,
} from '@/lib/syncrolum/payments/orders';

/**
 * Pull the Order resolution hints out of a Stripe event's
 * `data.object`. Different event types carry different shapes — this
 * function hides the branching so each handler only deals with the
 * resolved triple.
 */
function extractRefs(payload: StripeWebhookPayload): {
  merchantReference: string;
  providerChargeId: string;
  paymentIntentId: string | null;
} {
  const obj = (payload.data?.object ?? {}) as Record<string, unknown>;
  const typeStr = typeof payload.type === 'string' ? payload.type : '';

  // Checkout Session: use client_reference_id (our Order.id) + session.id
  // (the cs_* persisted as providerChargeId at charge time). The session
  // carries `payment_intent` once the PaymentIntent is created.
  if (typeStr.startsWith('checkout.session.')) {
    return {
      merchantReference: String(obj.client_reference_id ?? '').trim(),
      providerChargeId: String(obj.id ?? '').trim(),
      paymentIntentId:
        typeof obj.payment_intent === 'string' && obj.payment_intent ? obj.payment_intent : null,
    };
  }

  // PaymentIntent events: metadata.orderId if set, otherwise pi.id.
  if (typeStr.startsWith('payment_intent.')) {
    const metadata = (obj.metadata ?? {}) as Record<string, unknown>;
    return {
      merchantReference: String(metadata.orderId ?? '').trim(),
      providerChargeId: String(obj.id ?? '').trim(),
      paymentIntentId: typeof obj.id === 'string' && obj.id ? obj.id : null,
    };
  }

  // Charge / Refund events: metadata.orderId if set, fallback to
  // charge.payment_intent for cross-lookup on Order.providerChargeId.
  const metadata = (obj.metadata ?? {}) as Record<string, unknown>;
  const pi =
    typeof obj.payment_intent === 'string' && obj.payment_intent ? obj.payment_intent : null;
  return {
    merchantReference: String(metadata.orderId ?? '').trim(),
    providerChargeId: pi ?? String(obj.id ?? '').trim(),
    paymentIntentId: pi,
  };
}

export const POST = createWebhookHandler({
  prisma,
  provider: stripeWebhookProvider,

  async onPaid(payload, tx) {
    const { merchantReference, providerChargeId, paymentIntentId } = extractRefs(payload);

    let order = merchantReference
      ? await tx.order.findUnique({ where: { id: merchantReference } })
      : null;
    if (!order && providerChargeId) {
      order = await tx.order.findFirst({ where: { providerChargeId } });
    }
    if (!order && paymentIntentId) {
      order = await tx.order.findFirst({ where: { providerChargeId: paymentIntentId } });
    }
    if (!order) {
      if (merchantReference) {
        // Order insert lag — ask Stripe to retry.
        throw new Error('Order not found yet for reference: ' + merchantReference);
      }
      return {};
    }
    if (order.status === 'PAID') {
      return {};
    }

    // Le montant signé par Stripe doit couvrir la commande (même unité que
    // Order.amount : la session est créée avec unit_amount = Order.amount).
    const paidObj = (payload.data?.object ?? {}) as Record<string, unknown>;
    const amountPaid =
      typeof paidObj.amount_total === 'number'
        ? paidObj.amount_total
        : typeof paidObj.amount_received === 'number'
          ? paidObj.amount_received
          : null;
    const currencyPaid = typeof paidObj.currency === 'string' ? paidObj.currency : null;
    if (!paidAmountCoversOrder(order, amountPaid, currencyPaid)) {
      log.error('stripe.orders.amount_mismatch', {
        orderId: order.id,
        expectedAmount: order.amount,
        expectedCurrency: order.currency,
        amountPaid,
        currencyPaid,
      });
      return {};
    }

    // Swap cs_* → pi_* on the Order row so refund events (which only
    // carry pi_*) can find the row later.
    const nextProviderChargeId =
      paymentIntentId && paymentIntentId !== order.providerChargeId
        ? paymentIntentId
        : (order.providerChargeId ?? providerChargeId);

    await tx.order.update({
      where: { id: order.id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
        ...(nextProviderChargeId ? { providerChargeId: nextProviderChargeId } : {}),
        paymentMethod: 'CARD',
      },
    });

    if (order.userId) {
      await enqueueOutbox(tx, {
        kind: 'notification.payment_received',
        payload: {
          userId: order.userId,
          orderId: order.id,
          amount: order.amount,
          currency: order.currency,
        },
      });
    }
    if (order.customerEmail) {
      await enqueueOutbox(tx, {
        kind: 'email.payment_confirmation',
        payload: {
          to: order.customerEmail,
          orderId: order.id,
          amount: order.amount,
          currency: order.currency,
        },
      });
    }

    await creditAffiliateOnPaid(tx, {
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      metadata: order.metadata,
    });

    if (order.organizationId) {
      await processOrderPaymentSuccess(tx, {
        orderId: order.id,
        gatewayRef: nextProviderChargeId || merchantReference,
        paymentMethod: 'CARD',
        settledByCaller: true,
      });
    }

    return {};
  },

  async onRefunded(payload, tx) {
    const { merchantReference, providerChargeId, paymentIntentId } = extractRefs(payload);

    let order = merchantReference
      ? await tx.order.findUnique({ where: { id: merchantReference } })
      : null;
    if (!order && paymentIntentId) {
      order = await tx.order.findFirst({ where: { providerChargeId: paymentIntentId } });
    }
    if (!order && providerChargeId) {
      order = await tx.order.findFirst({ where: { providerChargeId } });
    }
    if (!order) return {};
    if (order.status === 'REFUNDED') return {};

    await tx.order.update({
      where: { id: order.id },
      data: { status: 'REFUNDED' },
    });
    await cancelAffiliateOnRefund(tx, {
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      metadata: order.metadata,
    });
    return {};
  },

  async onFailed(payload, tx) {
    const { merchantReference, providerChargeId, paymentIntentId } = extractRefs(payload);

    let order = merchantReference
      ? await tx.order.findUnique({ where: { id: merchantReference } })
      : null;
    if (!order && paymentIntentId) {
      order = await tx.order.findFirst({ where: { providerChargeId: paymentIntentId } });
    }
    if (!order && providerChargeId) {
      order = await tx.order.findFirst({ where: { providerChargeId } });
    }
    if (!order) return {};
    if (order.status === 'FAILED') return {};
    // Un échec tardif ou rejoué n'annule jamais une commande déjà réglée.
    if (order.status === 'PAID' || order.status === 'REFUNDED') return {};

    await tx.order.update({
      where: { id: order.id },
      data: { status: 'FAILED' },
    });

    if (order.organizationId) {
      const obj = (payload.data?.object ?? {}) as Record<string, unknown>;
      const lastErr = (obj.last_payment_error ?? {}) as Record<string, unknown>;
      const errorMessage =
        (typeof lastErr.message === 'string' && lastErr.message) ||
        (typeof obj.failure_message === 'string' && obj.failure_message) ||
        'Payment failed';
      await processOrderPaymentFailure(tx, {
        orderId: order.id,
        gatewayRef: paymentIntentId || providerChargeId || merchantReference,
        errorMessage,
      });
    }

    return {};
  },
});
