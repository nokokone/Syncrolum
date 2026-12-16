/**
 * POST /api/webhooks/saspay — Saspay payment webhook adapter.
 *
 * Thin shim over the PROTECTED factory at `lib/server/webhook/handler.ts`.
 * The factory handles all the hard parts (raw-body read, HMAC verify,
 * Serializable tx, WebhookLog upsert + dedup, dispatch, processedAt
 * write-back, outbox-inside-tx guarantee). This file only wires:
 *
 *   - the Saspay-specific `WebhookProvider` (HMAC scheme + payload parser)
 *   - per-event handlers that update Order rows and emit outbox events
 *
 * Event vocabulary (from SasPay docs):
 *   - transaction.success   → onPaid
 *   - transaction.failed    → onFailed
 *   - transaction.cancelled → onFailed
 *   - transaction.refunded  → onRefunded (not emitted by SasPay today,
 *     ready for a future rollout — the adapter already classifies it)
 *   - transaction.created / settlement.* / wallet_transfer.* → "other",
 *     logged by the factory but no side-effect wired yet.
 *
 * Reconciliation strategy (same as the Bictorys webhook):
 *   1. Primary key = merchant reference (`Order.id` passed as
 *      `externalRef` at charge time). SasPay echoes it back on the webhook
 *      envelope as `data.reference` for transactions we initiated.
 *   2. Fallback key = `providerChargeId` (stored on the Order row at
 *      charge time) when the reference is missing (test fixtures, hand-
 *      crafted replays).
 *   3. If neither resolves the Order, THROW so SasPay retries the webhook
 *      later — gives the DB time to catch up on charge-side inserts.
 *
 * CLAUDE.md invariants honored:
 *   - runtime = 'nodejs' (factory needs Buffer/crypto + Prisma).
 *   - dynamic = 'force-dynamic' (no POST caching).
 *   - This file NEVER touches the request body — factory reads the raw
 *     bytes for byte-identical HMAC verification.
 *   - Side-effects go through `enqueueOutbox(tx, ...)` INSIDE the
 *     factory's Serializable transaction (never via post-commit closures).
 *
 * V5.5 — this is the Mobile-Money webhook for Syncrolum v1 (per the
 * Saspay decision recorded in .planning/SASPAY_BRIEF.md). The legacy
 * `/api/webhooks/bictorys` route stays wired in parallel until the v1
 * cut-over flips `PAYMENT_PROVIDER=saspay`.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import 'server-only';
import { createWebhookHandler } from '@/lib/server/webhook/handler';
import { saspayWebhookProvider } from '@/lib/server/webhook/saspay';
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

/**
 * Extract the SasPay transaction id + merchant reference from the
 * envelope `data` sub-object, falling back to the flat shape some
 * events use.
 */
function extractRefs(payload: Record<string, unknown>): {
  providerChargeId: string;
  merchantReference: string;
  paymentMethod: string | null;
} {
  const data =
    (payload.data && typeof payload.data === 'object'
      ? (payload.data as Record<string, unknown>)
      : payload) ?? {};
  const providerChargeId = String(data.id ?? payload.id ?? '').trim();
  const merchantReference = String(data.reference ?? payload.reference ?? '').trim();
  const network = data.network ?? payload.network;
  const paymentMethod = typeof network === 'string' && network ? network : null;
  return { providerChargeId, merchantReference, paymentMethod };
}

export const POST = createWebhookHandler({
  prisma,
  provider: saspayWebhookProvider,

  async onPaid(payload, tx) {
    const payloadRecord = payload as unknown as Record<string, unknown>;
    const { providerChargeId, merchantReference, paymentMethod } = extractRefs(payloadRecord);

    let order = merchantReference
      ? await tx.order.findUnique({ where: { id: merchantReference } })
      : null;
    if (!order && providerChargeId) {
      order = await tx.order.findFirst({ where: { providerChargeId } });
    }
    if (!order) {
      if (merchantReference) {
        // Order insert lag — ask SasPay to retry.
        throw new Error('Order not found yet for reference: ' + merchantReference);
      }
      return {};
    }
    if (order.status === 'PAID') {
      return { ok: true, alreadyPaid: true } as unknown as Record<string, unknown>;
    }

    await tx.order.update({
      where: { id: order.id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
        ...(providerChargeId ? { providerChargeId } : {}),
        ...(paymentMethod !== null ? { paymentMethod } : {}),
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
        gatewayRef: providerChargeId || merchantReference,
        paymentMethod,
        settledByCaller: true,
      });
    }

    return {};
  },

  async onRefunded(payload, tx) {
    const payloadRecord = payload as unknown as Record<string, unknown>;
    const { providerChargeId, merchantReference } = extractRefs(payloadRecord);

    let order = merchantReference
      ? await tx.order.findUnique({ where: { id: merchantReference } })
      : null;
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
    const payloadRecord = payload as unknown as Record<string, unknown>;
    const { providerChargeId, merchantReference } = extractRefs(payloadRecord);

    let order = merchantReference
      ? await tx.order.findUnique({ where: { id: merchantReference } })
      : null;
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
      const data =
        (payloadRecord.data && typeof payloadRecord.data === 'object'
          ? (payloadRecord.data as Record<string, unknown>)
          : payloadRecord) ?? {};
      const errorMessage = String(
        data.error_message ?? data.message ?? payloadRecord.error_message ?? 'Payment failed',
      );
      await processOrderPaymentFailure(tx, {
        orderId: order.id,
        gatewayRef: providerChargeId || merchantReference,
        errorMessage,
      });
    }

    return {};
  },
});
