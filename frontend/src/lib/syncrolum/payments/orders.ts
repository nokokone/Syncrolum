import 'server-only';
import { prisma } from '@/lib/server/prisma';
import { fireAutomations } from '@/lib/syncrolum/automations';
import { log } from '@/lib/server/observability/log';
import { creditWallet } from '@/lib/syncrolum/billing/wallet';
import { getRedis } from '@/lib/server/redis';
import type { Prisma } from '@prisma/client';

export interface OrderPaymentSuccessResult {
  success: boolean;
  orderId?: string;
  alreadyPaid?: boolean;
}

/**
 * Executes post-payment reconciliation for sub-account orders.
 *
 * Invariants:
 * 1. Idempotent: safe to invoke multiple times (returns alreadyPaid: true).
 * 2. Atomic state update: Order.status = PAID, Transaction.status = SUCCESS.
 * 3. CRM Lifecycle: Contact.stage = CUSTOMER.
 * 4. Interoperability with Sprint 2: Fires ORDER_COMPLETED into DAG Workflows engine.
 */
export async function processOrderPaymentSuccess(
  txOrPrisma: Prisma.TransactionClient | typeof prisma,
  params: {
    orderId?: string | undefined;
    gatewayRef?: string | undefined;
    paymentMethod?: string | null | undefined;
  },
): Promise<OrderPaymentSuccessResult> {
  let resolvedOrderId = params.orderId;

  // If gatewayRef is provided, look up by Transaction.gatewayRef or Order.providerChargeId
  if (!resolvedOrderId && params.gatewayRef) {
    const txRow = await txOrPrisma.transaction.findUnique({
      where: { gatewayRef: params.gatewayRef },
      select: { orderId: true },
    });
    if (txRow) {
      resolvedOrderId = txRow.orderId;
    }
  }

  const order = await txOrPrisma.order.findFirst({
    where: resolvedOrderId
      ? { id: resolvedOrderId }
      : params.gatewayRef
        ? { OR: [{ providerChargeId: params.gatewayRef }, { id: params.gatewayRef }] }
        : { id: '__none__' },
    select: {
      id: true,
      status: true,
      organizationId: true,
      contactId: true,
      productId: true,
      amount: true,
      currency: true,
    },
  });

  if (!order) {
    log.warn('orders.payment_success.order_not_found', { params });
    return { success: false };
  }

  if (order.status === 'PAID') {
    return { success: true, orderId: order.id, alreadyPaid: true };
  }

  // 1. Update Order
  await txOrPrisma.order.update({
    where: { id: order.id },
    data: {
      status: 'PAID',
      paidAt: new Date(),
      ...(params.paymentMethod ? { paymentMethod: params.paymentMethod } : {}),
    },
  });

  // 2. Update Transactions
  await txOrPrisma.transaction.updateMany({
    where: { orderId: order.id },
    data: {
      status: 'SUCCESS',
    },
  });

  // 3. Gestion Spéciale : Commande de Rechargement de Portefeuille (TOPUP)
  const isTopupOrder =
    order.productId === 'TOPUP' || order.id.startsWith('topup_');

  if (isTopupOrder && order.organizationId) {
    await creditWallet({
      organizationId: order.organizationId,
      amountCents: order.amount,
      description: `Recharge automatique Mobile Money (${params.paymentMethod ?? 'Mobile Money'})`,
      serviceCategory: 'SMS',
      metadata: {
        orderId: order.id,
        gatewayRef: params.gatewayRef,
        paymentMethod: params.paymentMethod,
      },
    }).catch((err) => {
      log.error('orders.payment_success.wallet_credit_failed', {
        orderId: order.id,
        error: err instanceof Error ? err.message : String(err),
      });
    });

    // Synchronisation instantanée du cache Upstash Redis
    const redis = getRedis();
    if (redis) {
      const wallet = await txOrPrisma.wallet.findFirst({
        where: { organizationId: order.organizationId },
        select: { balanceCents: true },
      });
      if (wallet) {
        await redis
          .set(`wallet:balance:${order.organizationId}`, String(wallet.balanceCents), { ex: 60 })
          .catch(() => {});
      }
    }

    return { success: true, orderId: order.id };
  }

  // 4. Avance du Contact au stade CUSTOMER (Produits physiques & digitaux)
  if (order.contactId) {
    await txOrPrisma.contact.update({
      where: { id: order.contactId },
      data: {
        stage: 'CUSTOMER',
      },
    });
  }

  // 5. Déclenchement des Workflows DAG (ORDER_COMPLETED)
  if (order.organizationId) {
    try {
      await fireAutomations(order.organizationId, 'ORDER_COMPLETED', {
        contactId: order.contactId ?? undefined,
        orderId: order.id,
        productId: order.productId ?? undefined,
        amountCents: order.amount,
        currency: order.currency,
      });
    } catch (err) {
      log.error('orders.payment_success.automation_failed', {
        orderId: order.id,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return { success: true, orderId: order.id };
}

export async function processOrderPaymentFailure(
  txOrPrisma: Prisma.TransactionClient | typeof prisma,
  params: {
    orderId?: string | undefined;
    gatewayRef?: string | undefined;
    errorMessage?: string | undefined;
  },
): Promise<{ success: boolean; orderId?: string }> {
  let resolvedOrderId = params.orderId;

  if (!resolvedOrderId && params.gatewayRef) {
    const txRow = await txOrPrisma.transaction.findUnique({
      where: { gatewayRef: params.gatewayRef },
      select: { orderId: true },
    });
    if (txRow) {
      resolvedOrderId = txRow.orderId;
    }
  }

  const order = await txOrPrisma.order.findFirst({
    where: resolvedOrderId
      ? { id: resolvedOrderId }
      : params.gatewayRef
        ? { OR: [{ providerChargeId: params.gatewayRef }, { id: params.gatewayRef }] }
        : { id: '__none__' },
    select: { id: true },
  });

  if (!order) return { success: false };

  await txOrPrisma.order.update({
    where: { id: order.id },
    data: { status: 'FAILED' },
  });

  await txOrPrisma.transaction.updateMany({
    where: { orderId: order.id },
    data: {
      status: 'FAILED',
      errorMessage: params.errorMessage ?? 'Payment failed',
    },
  });

  return { success: true, orderId: order.id };
}
