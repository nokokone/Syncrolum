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
  /** Renseigné quand le paiement est refusé (ex. AMOUNT_MISMATCH). */
  reason?: string;
}

/**
 * Vérifie qu'un paiement signé par la passerelle couvre la commande.
 * Montants en entiers, dans la plus petite unité de la devise (même unité
 * que `Order.amount`), sans aucune conversion flottante.
 *
 * - `amountPaid` absent : la passerelle ne le fournit pas, rien à comparer.
 * - Un montant payé inférieur au montant de la commande est refusé.
 * - Une devise différente (comparaison insensible à la casse) est refusée.
 */
export function paidAmountCoversOrder(
  order: { amount: number; currency: string },
  amountPaid: number | null | undefined,
  currencyPaid: string | null | undefined,
): boolean {
  if (currencyPaid && currencyPaid.toUpperCase() !== order.currency.toUpperCase()) {
    return false;
  }
  if (amountPaid === null || amountPaid === undefined) return true;
  if (!Number.isSafeInteger(amountPaid)) return false;
  return amountPaid >= order.amount;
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
    /** Montant réellement payé, en plus petite unité (si la passerelle le donne). */
    amountPaid?: number | null | undefined;
    /** Devise réellement payée (si la passerelle la donne). */
    currencyPaid?: string | null | undefined;
    /**
     * L'appelant (webhook Bictorys, SasPay, PayPal, Stripe orders) vient lui-même
     * de passer la commande en PAID dans la même transaction, après ses propres
     * gardes. Sans ce drapeau, la fonction verrait la commande déjà payée et
     * sauterait crédit du portefeuille, inscriptions et automatisations.
     */
    settledByCaller?: boolean | undefined;
    /**
     * Refuse les commandes de recharge du portefeuille. Utilisé par le webhook
     * Stripe Connect : un paiement encaissé sur le compte connecté d'un
     * locataire ne doit jamais créditer un portefeuille Syncrolum.
     */
    refuseWalletTopup?: boolean | undefined;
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
      funnelStepId: true,
      metadata: true,
    },
  });

  if (!order) {
    log.warn('orders.payment_success.order_not_found', { params });
    return { success: false };
  }

  if (order.status === 'PAID' && !params.settledByCaller) {
    return { success: true, orderId: order.id, alreadyPaid: true };
  }

  // 0a. Une recharge du portefeuille ne se règle que sur le compte plateforme.
  const isTopup = order.productId === 'TOPUP' || order.id.startsWith('topup_');
  if (isTopup && params.refuseWalletTopup) {
    log.error('orders.payment_success.topup_refused', {
      orderId: order.id,
      gatewayRef: params.gatewayRef,
    });
    return { success: false, orderId: order.id, reason: 'TOPUP_NOT_ALLOWED' };
  }

  // 0. Le paiement signé doit couvrir la commande (montant et devise).
  // Sinon la commande reste en attente et l'écart est journalisé pour
  // vérification manuelle : rien n'est livré, rien n'est crédité.
  if (!paidAmountCoversOrder(order, params.amountPaid, params.currencyPaid)) {
    log.error('orders.payment_success.amount_mismatch', {
      orderId: order.id,
      expectedAmount: order.amount,
      expectedCurrency: order.currency,
      amountPaid: params.amountPaid ?? null,
      currencyPaid: params.currencyPaid ?? null,
      gatewayRef: params.gatewayRef,
    });
    return { success: false, orderId: order.id, reason: 'AMOUNT_MISMATCH' };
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
  const isTopupOrder = order.productId === 'TOPUP' || order.id.startsWith('topup_');

  if (isTopupOrder && order.organizationId) {
    // Crédit dans la même transaction que le passage en PAID : si le
    // crédit échoue, toute la transaction est annulée et l'erreur remonte,
    // la passerelle relivre le webhook. Plus de commande PAID sans crédit.
    await creditWallet(
      {
        organizationId: order.organizationId,
        amountCents: order.amount,
        description: `Recharge automatique Mobile Money (${params.paymentMethod ?? 'Mobile Money'})`,
        serviceCategory: 'SMS',
        metadata: {
          orderId: order.id,
          gatewayRef: params.gatewayRef,
          paymentMethod: params.paymentMethod,
        },
      },
      txOrPrisma,
    );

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

  // 4b. Réconciliation Funnel Builder (Événement PURCHASE, Inscription Course, Tags CRM)
  const orderMetadata = (order.metadata as Record<string, unknown>) ?? {};
  const funnelId = (orderMetadata.funnelId as string | undefined) ?? undefined;
  const funnelStepId = (order.funnelStepId ?? orderMetadata.stepId) as string | undefined;

  if (funnelId && funnelStepId && 'funnelEvent' in txOrPrisma && txOrPrisma.funnelEvent) {
    try {
      await txOrPrisma.funnelEvent.create({
        data: {
          funnelId,
          stepId: funnelStepId,
          eventType: 'PURCHASE',
          revenueXof: order.amount,
          contactId: order.contactId ?? null,
          sessionId: (orderMetadata.sessionId as string) ?? '',
          variant: (orderMetadata.variant as string) ?? 'A',
        },
      });
    } catch (err) {
      log.error('orders.payment_success.funnel_event_failed', {
        orderId: order.id,
        error: err instanceof Error ? err.message : String(err),
      });
    }

    // Inscription automatique Formation (Offre principale & Order Bump)
    const coursesToEnroll: string[] = [];
    if (orderMetadata.courseId && typeof orderMetadata.courseId === 'string') {
      coursesToEnroll.push(orderMetadata.courseId);
    }
    if (orderMetadata.bumpCourseId && typeof orderMetadata.bumpCourseId === 'string') {
      coursesToEnroll.push(orderMetadata.bumpCourseId);
    }

    if (
      order.organizationId &&
      order.contactId &&
      coursesToEnroll.length > 0 &&
      'courseEnrollment' in txOrPrisma &&
      txOrPrisma.courseEnrollment
    ) {
      for (const courseId of coursesToEnroll) {
        try {
          // Isolation : on n'inscrit qu'à une formation de l'organisation de la commande.
          const course = await txOrPrisma.course.findFirst({
            where: { id: courseId, organizationId: order.organizationId },
            select: { id: true },
          });
          if (!course) {
            log.warn('orders.payment_success.course_foreign_org', {
              courseId,
              orderId: order.id,
            });
            continue;
          }
          await txOrPrisma.courseEnrollment.upsert({
            where: {
              courseId_contactId: {
                courseId,
                contactId: order.contactId,
              },
            },
            create: {
              organizationId: order.organizationId,
              courseId,
              contactId: order.contactId,
              orderId: order.id,
              status: 'ACTIVE',
            },
            update: {
              status: 'ACTIVE',
              orderId: order.id,
            },
          });
        } catch (err) {
          log.error('orders.payment_success.course_enrollment_failed', {
            courseId,
            orderId: order.id,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
    }

    // Application des tags CRM
    const tagsToApply: string[] = [];
    if (orderMetadata.applyTag && typeof orderMetadata.applyTag === 'string') {
      tagsToApply.push(orderMetadata.applyTag);
    }
    if (orderMetadata.bumpApplyTag && typeof orderMetadata.bumpApplyTag === 'string') {
      tagsToApply.push(orderMetadata.bumpApplyTag);
    }

    if (order.contactId && tagsToApply.length > 0) {
      try {
        const contact = await txOrPrisma.contact.findUnique({
          where: { id: order.contactId },
          select: { tags: true },
        });
        if (contact) {
          const currentTags = Array.isArray(contact.tags) ? contact.tags : [];
          const newTags = Array.from(new Set([...currentTags, ...tagsToApply]));
          await txOrPrisma.contact.update({
            where: { id: order.contactId },
            data: { tags: newTags },
          });
        }
      } catch (err) {
        log.error('orders.payment_success.tag_application_failed', {
          orderId: order.id,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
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
): Promise<{ success: boolean; orderId?: string; ignored?: boolean }> {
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
    select: { id: true, status: true },
  });

  if (!order) return { success: false };

  // Un échec tardif (ancienne tentative, événement rejoué ou hors ordre) ne
  // doit jamais annuler une commande déjà payée ou remboursée.
  if (order.status === 'PAID' || order.status === 'REFUNDED') {
    log.warn('orders.payment_failure.ignored_settled_order', {
      orderId: order.id,
      status: order.status,
    });
    return { success: true, orderId: order.id, ignored: true };
  }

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
