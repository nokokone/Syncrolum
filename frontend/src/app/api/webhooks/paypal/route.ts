/**
 * POST /api/webhooks/paypal — PayPal Order-payment webhook.
 *
 * Follows the same architecture as /api/webhooks/saspay and
 * /api/webhooks/stripe/orders: factory-based, Serializable tx, outbox-
 * inside-tx, WebhookLog dedup. PayPal-specific quirk:
 *
 *   `createWebhookHandler`'s provider.verifySignature is SYNCHRONOUS. For
 *   PayPal that means SHAPE CHECK ONLY (5 required headers). The real
 *   RSA verification is an ASYNC API round-trip to
 *   `POST /v1/notifications/verify-webhook-signature`. We call it INSIDE
 *   each event handler as the first step, BEFORE touching any DB row.
 *   If it fails, we THROW — the factory rolls back the Serializable tx
 *   (incl. the WebhookLog row the factory inserts) and returns 500 so
 *   PayPal retries. Failed signatures therefore never persist anything.
 *
 * PayPal reference-id discipline:
 *   - At charge time, `payments/paypal.ts::charge()` sets
 *     `purchase_units[0].reference_id = Order.id`. PayPal echoes it back
 *     as `resource.custom_id` on capture events, which is what
 *     `extractIds` reads as `externalId` for dedup + lookup.
 *   - `providerChargeId` at charge time is the PayPal Order id (ex.
 *     `3ABC456DEF789`). The REAL capture id (needed for refunds) only
 *     arrives via `PAYMENT.CAPTURE.COMPLETED.resource.id`. The onPaid
 *     handler swaps `order_id → capture_id` on the Order row, same
 *     pattern Stripe's route uses for `cs_* → pi_*`. Without this swap,
 *     a later refund call fails with a 404 (PayPal rejects a refund
 *     targeting an Order id).
 *
 * CLAUDE.md invariants honored:
 *   - runtime = 'nodejs' + dynamic = 'force-dynamic'
 *   - Factory reads raw body — this file never touches it
 *   - `enqueueOutbox(tx, …)` inside the Serializable tx — no post-commit
 *     closures
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import 'server-only';
import { createWebhookHandler } from '@/lib/server/webhook/handler';
import { paypalWebhookProvider, verifyPaypalWebhookSignature } from '@/lib/server/webhook/paypal';
import type { PaypalWebhookPayload } from '@/lib/server/payments/paypal';
import { enqueueOutbox } from '@/lib/server/outbox';
import { prisma } from '@/lib/server/prisma';
import {
  creditAffiliateOnPaid,
  cancelAffiliateOnRefund,
} from '@/lib/syncrolum/affiliates/commissions';
import {
  processOrderPaymentSuccess,
  processOrderPaymentFailure,
} from '@/lib/syncrolum/payments/orders';
import type { NextRequest } from 'next/server';

/**
 * Pull reconciliation hints out of the event. PayPal webhook events have
 * three reference shapes depending on type:
 *   - PAYMENT.CAPTURE.COMPLETED / DENIED / PENDING → `resource.id` IS the
 *     capture id; `resource.custom_id` is the Order.id (reference_id at
 *     charge time), `resource.supplementary_data.related_ids.order_id`
 *     carries the PayPal Order id.
 *   - PAYMENT.CAPTURE.REFUNDED / REVERSED → `resource.id` is the REFUND
 *     id (NOT the capture id). The capture id is in
 *     `resource.supplementary_data.related_ids.capture_id`; the Order.id
 *     is usually not echoed back, so we rely on the capture id
 *     fallback.
 *   - CHECKOUT.ORDER.* → `resource.purchase_units[0].reference_id` is
 *     the Order.id; `resource.id` is the PayPal Order id.
 */
function extractRefs(payload: PaypalWebhookPayload): {
  merchantReference: string;
  captureId: string | null;
  paypalOrderId: string | null;
} {
  const resource = (payload.resource ?? {}) as Record<string, unknown>;
  const supplementaryData = (resource.supplementary_data ?? {}) as Record<string, unknown>;
  const relatedIds = (supplementaryData.related_ids ?? {}) as Record<string, unknown>;
  const purchaseUnits = Array.isArray(resource.purchase_units)
    ? (resource.purchase_units as Array<Record<string, unknown>>)
    : [];
  const firstPU = purchaseUnits[0] ?? {};

  const type = payload.event_type ?? '';

  const merchantReference = String(
    resource.custom_id ?? resource.reference_id ?? firstPU.reference_id ?? firstPU.custom_id ?? '',
  ).trim();

  let captureId: string | null = null;
  if (
    type === 'PAYMENT.CAPTURE.COMPLETED' ||
    type === 'PAYMENT.CAPTURE.DENIED' ||
    type === 'PAYMENT.CAPTURE.PENDING'
  ) {
    if (typeof resource.id === 'string') captureId = resource.id;
  } else if (type.startsWith('PAYMENT.CAPTURE.')) {
    // REFUNDED, REVERSED — capture id is in related_ids.capture_id
    if (typeof relatedIds.capture_id === 'string') captureId = relatedIds.capture_id;
  }

  let paypalOrderId: string | null = null;
  if (type.startsWith('CHECKOUT.ORDER.')) {
    if (typeof resource.id === 'string') paypalOrderId = resource.id;
  } else if (typeof relatedIds.order_id === 'string') {
    paypalOrderId = relatedIds.order_id;
  }

  return { merchantReference, captureId, paypalOrderId };
}

/**
 * Factory handler — we wrap the factory POST so we can run the async RSA
 * verification BEFORE the factory reads the body a second time. The
 * factory's own sync verify (shape check) runs inside it.
 *
 * NOTE: `req.arrayBuffer()` can only be called once per request.
 * `verifyOrThrow` consumes the body; we therefore reconstruct a fresh
 * request from the captured bytes before delegating to the factory
 * handler. This keeps the HMAC-integrity invariant (raw bytes signed by
 * the provider) while letting us verify first.
 */
const factoryPost = createWebhookHandler({
  prisma,
  provider: paypalWebhookProvider,

  async onPaid(payload, tx) {
    const { merchantReference, captureId, paypalOrderId } = extractRefs(payload);

    // Reconciliation :
    //   1. `custom_id` (Order.id persisted at charge via reference_id)
    //   2. existing `providerChargeId` on the Order row (set at charge
    //      time with the PayPal Order id). The capture id we just got
    //      REPLACES this value so later refunds resolve the row.
    let order = merchantReference
      ? await tx.order.findUnique({ where: { id: merchantReference } })
      : null;
    if (!order && paypalOrderId) {
      order = await tx.order.findFirst({ where: { providerChargeId: paypalOrderId } });
    }
    if (!order && captureId) {
      order = await tx.order.findFirst({ where: { providerChargeId: captureId } });
    }
    if (!order) {
      if (merchantReference) {
        // Order insert lag — ask PayPal to retry.
        throw new Error('Order not found yet for reference: ' + merchantReference);
      }
      return {};
    }
    if (order.status === 'PAID') {
      return {};
    }

    // Swap PayPal Order id → capture id so refunds can target the right
    // object (PayPal refunds take a capture id, not an order id).
    const nextProviderChargeId = captureId ?? order.providerChargeId ?? paypalOrderId ?? undefined;

    await tx.order.update({
      where: { id: order.id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
        ...(nextProviderChargeId ? { providerChargeId: nextProviderChargeId } : {}),
        paymentMethod: 'PAYPAL',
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
        paymentMethod: 'PAYPAL',
        settledByCaller: true,
      });
    }

    return {};
  },

  async onRefunded(payload, tx) {
    const { merchantReference, captureId, paypalOrderId } = extractRefs(payload);

    let order = merchantReference
      ? await tx.order.findUnique({ where: { id: merchantReference } })
      : null;
    if (!order && captureId) {
      order = await tx.order.findFirst({ where: { providerChargeId: captureId } });
    }
    if (!order && paypalOrderId) {
      order = await tx.order.findFirst({ where: { providerChargeId: paypalOrderId } });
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
    const { merchantReference, captureId, paypalOrderId } = extractRefs(payload);

    let order = merchantReference
      ? await tx.order.findUnique({ where: { id: merchantReference } })
      : null;
    if (!order && captureId) {
      order = await tx.order.findFirst({ where: { providerChargeId: captureId } });
    }
    if (!order && paypalOrderId) {
      order = await tx.order.findFirst({ where: { providerChargeId: paypalOrderId } });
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
      const resource = (payload.resource ?? {}) as Record<string, unknown>;
      const statusDetails = (resource.status_details ?? {}) as Record<string, unknown>;
      const errorMessage =
        (typeof statusDetails.reason === 'string' && statusDetails.reason) ||
        (typeof resource.status_code === 'string' && resource.status_code) ||
        payload.summary ||
        'Payment failed';
      await processOrderPaymentFailure(tx, {
        orderId: order.id,
        gatewayRef: captureId || paypalOrderId || merchantReference,
        errorMessage,
      });
    }

    return {};
  },
});

/**
 * Public POST wrapper — runs async RSA verification BEFORE delegating to
 * the factory. We consume `req.arrayBuffer()` ourselves (verification
 * needs the raw bytes), then reconstruct a fresh NextRequest with the
 * identical body for the factory to re-read. This mirrors the usual
 * webhook pattern while keeping HMAC integrity.
 *
 * Why not run the async verify inside onPaid/onRefunded/onFailed? Doing
 * so would mean the factory already inserted the WebhookLog row in the
 * same tx — a throw from inside the handler DOES roll it back, but the
 * factory's own synchronous shape-check path lets forged events reach
 * the handler and pay the cost of an API round-trip. Verifying BEFORE
 * delegation keeps forged events out of the tx entirely.
 */
export async function POST(req: NextRequest): Promise<Response> {
  const rawBody = Buffer.from(await req.arrayBuffer());
  const headers: Record<string, string> = {};
  req.headers.forEach((v, k) => {
    headers[k.toLowerCase()] = v;
  });

  const verif = await verifyPaypalWebhookSignature(rawBody, headers);
  if (!verif.valid) {
    const { NextResponse } = await import('next/server');
    return NextResponse.json({ error: 'Invalid signature', reason: verif.reason }, { status: 401 });
  }

  const replay = new Request(req.url, {
    method: 'POST',
    headers: req.headers,
    body: rawBody,
  }) as unknown as NextRequest;

  return factoryPost(replay);
}
