/**
 * POST /api/webhooks/bictorys — Bictorys payment webhook adapter.
 *
 * Thin shim over the battle-tested factory at `lib/server/webhook/handler.ts`
 * (PROTECTED — never modified). The factory does ALL the hard work: raw-body
 * read via arrayBuffer, HMAC verify, Serializable transaction, WebhookLog
 * upsert + dedup, dispatch, processedAt write-back. This file only wires:
 *   - the Bictorys-specific WebhookProvider (HMAC + payload parser)
 *   - per-event handlers that update Order rows + emit outbox events
 *
 * CLAUDE.md invariants honored here:
 *   - runtime = 'nodejs' is exported below (Buffer/crypto + Prisma — the
 *     runtime-enforcement test fails CI otherwise).
 *   - dynamic = 'force-dynamic' is exported below (prevents accidental POST
 *     caching by Next.js).
 *   - This file NEVER reads the request body. The factory itself reads the
 *     raw bytes for byte-identical HMAC verification — reading the body here
 *     would be a silent HMAC regression.
 *   - Side-effects use enqueueOutbox(tx, ...) INSIDE the same Serializable tx
 *     the factory opens — never via after-commit closures (D-04 outbox-not-
 *     closures invariant).
 *
 * Phase 5 / Plan 05-02. WH-01 + WH-02.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import 'server-only';
import { createWebhookHandler } from '@/lib/server/webhook/handler';
import { bictorysWebhookProvider } from '@/lib/server/webhook/bictorys';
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

export const POST = createWebhookHandler({
  prisma,
  provider: bictorysWebhookProvider,

  async onPaid(payload, tx) {
    // 1. Réconciliation Commande / Opérateur (Faille P-01) :
    // Séparation stricte entre l'ID de livraison opérateur et la référence marchande locale (orderId).
    const merchantReference = String(
      payload.reference ??
        payload.paymentReference ??
        payload.payment_reference ??
        payload.orderId ??
        payload.order_id ??
        '',
    ).trim();

    const providerChargeId = String(
      payload.charge_id ?? payload.chargeId ?? payload.id ?? '',
    ).trim();

    // Recherche prioritaire par référence marchande locale injectée à la création
    let order = merchantReference
      ? await tx.order.findUnique({
          where: { id: merchantReference },
        })
      : null;

    // Fallback de sécurité sur providerChargeId si référence marchande absente
    if (!order && providerChargeId) {
      order = await tx.order.findFirst({
        where: { providerChargeId },
      });
    }

    if (!order) {
      // Si la référence marchande était fournie mais que l'ordre n'existe pas encore localement
      // (latence d'insertion), lever une erreur force le PSP à retenter plus tard,
      // donnant le temps à l'UI / backend de terminer son insertion.
      if (merchantReference) {
        throw new Error('Order not found yet for reference: ' + merchantReference);
      }
      return {}; // unknown charge sans référence marchande (ex: test fixture)
    }

    // Idempotence absolue : si la commande est déjà marquée PAID, victoire silencieuse
    if (order.status === 'PAID') {
      return { ok: true, alreadyPaid: true } as unknown as Record<string, unknown>;
    }

    const paymentMethod = payload.payment_method ? String(payload.payment_method) : null;

    await tx.order.update({
      where: { id: order.id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
        ...(providerChargeId ? { providerChargeId } : {}),
        ...(paymentMethod !== null ? { paymentMethod } : {}),
      },
    });

    // Outbox emits stay inside the factory's Serializable tx so the rows
    // commit atomically with the status change. The drain cron picks them up
    // out-of-band.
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

    // Syncrolum: if the order carries metadata.affiliateSlug, credit the
    // referring affiliate inside the same Serializable tx so the commission
    // commits atomically with the PAID status.
    await creditAffiliateOnPaid(tx, {
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      metadata: order.metadata,
    });

    // Syncrolum Sub-Account Sales Engine (Sprint 3):
    // If order is linked to a tenant organization, reconcile Transaction, Contact & DAG Workflows.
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
    const merchantReference = String(
      payload.reference ??
        payload.paymentReference ??
        payload.payment_reference ??
        payload.orderId ??
        payload.order_id ??
        '',
    ).trim();
    const providerChargeId = String(
      payload.charge_id ?? payload.chargeId ?? payload.id ?? '',
    ).trim();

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
    // Syncrolum: a refund cancels any still-pending affiliate commission for
    // this order (paid-out commissions are kept — manual review case).
    // Note: notification.refund_received would require touching the PROTECTED
    // outbox dispatcher switch, so we handle this inline in the same tx
    // rather than enqueueing a new outbox kind.
    await cancelAffiliateOnRefund(tx, {
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      metadata: order.metadata,
    });
    return {};
  },

  async onFailed(payload, tx) {
    const merchantReference = String(
      payload.reference ??
        payload.paymentReference ??
        payload.payment_reference ??
        payload.orderId ??
        payload.order_id ??
        '',
    ).trim();
    const providerChargeId = String(
      payload.charge_id ?? payload.chargeId ?? payload.id ?? '',
    ).trim();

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
      await processOrderPaymentFailure(tx, {
        orderId: order.id,
        gatewayRef: providerChargeId || merchantReference,
        errorMessage: String(payload.error_message ?? payload.message ?? 'Payment failed'),
      });
    }

    return {};
  },
});
