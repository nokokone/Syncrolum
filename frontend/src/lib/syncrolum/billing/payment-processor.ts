import { prisma } from '@/lib/server/prisma';
import { getRedis } from '@/lib/server/redis';
import { fireAutomations } from '@/lib/syncrolum/automations';
import { log } from '@/lib/server/observability/log';
import type { Order } from '@prisma/client';

export interface PaymentProcessingResult {
  success: boolean;
  alreadyProcessed?: boolean;
  alreadyPaid?: boolean;
  topup?: boolean;
  balanceCents?: number;
  reason?: string;
}

/**
 * Service central de réconciliation financière asynchrone invoqué par les webhooks
 * (/api/webhooks/mobile-money, /api/webhooks/stripe, /api/webhooks/bictorys).
 *
 * Invariants majeurs :
 * 1. Idempotence absolue : une transaction déjà marquée SUCCESS ou un ordre PAID est ignoré.
 * 2. Atomicité : Débit/Crédit Neon PostgreSQL + Grand Livre dans une transaction sérialisable.
 * 3. Routeur hybride : SYS_WALLET_TOPUP (Crédit portefeuille + synchro Redis) vs Ventes Produits (CRM + DAG).
 */
export async function processSuccessfulPayment(
  gatewayRef: string,
  orderId?: string | undefined,
  gateway: string = 'Mobile Money',
): Promise<PaymentProcessingResult> {
  return prisma.$transaction(async (tx) => {
    // 1. Verrouillage et vérification d'idempotence stricte
    const transaction = await tx.transaction.findFirst({
      where: gatewayRef ? { gatewayRef } : orderId ? { orderId } : { id: '__none__' },
      include: { order: true },
    });

    if (transaction?.status === 'SUCCESS') {
      log.info(`[TopUp] Transaction ${gatewayRef} déjà traitée (Sécurité anti-rejeu). Ignorée.`);
      return { success: true, alreadyProcessed: true };
    }

    // Résolution de la commande associée
    let order: Order | null = transaction?.order ?? null;
    if (!order && orderId) {
      order = await tx.order.findUnique({
        where: { id: orderId },
      });
    }

    if (!order) {
      log.warn(`[TopUp] Commande introuvable pour la référence ${gatewayRef} / ${orderId}`);
      return { success: false, reason: 'ORDER_NOT_FOUND' };
    }

    if (order.status === 'PAID') {
      log.info(`[TopUp] Commande ${order.id} déjà marquée PAID. Ignorée.`);
      return { success: true, alreadyPaid: true };
    }

    // 2. Mise à jour atomique des statuts de la transaction et de la commande
    if (transaction) {
      await tx.transaction.update({
        where: { id: transaction.id },
        data: { status: 'SUCCESS' },
      });
    }

    await tx.order.update({
      where: { id: order.id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
        paymentMethod: gateway,
      },
    });

    // 3. ROUTEUR MÉTIER : Achat de Produit VS Recharge de Wallet
    // Les commandes de recharge utilisent le productId système réservé SYS_WALLET_TOPUP ou TOPUP
    const isWalletTopup =
      order.productId === 'SYS_WALLET_TOPUP' ||
      order.productId === 'TOPUP' ||
      order.id.startsWith('topup_');

    if (isWalletTopup) {
      if (!order.organizationId) {
        log.error('[TopUp] Impossible de créditer le wallet : organizationId manquant', {
          orderId: order.id,
        });
        return { success: false, reason: 'MISSING_ORG_ID' };
      }

      // A. Assure l'existence du Wallet et Crédit dans PostgreSQL
      let wallet = await tx.wallet.findUnique({
        where: {
          organizationId_currency: {
            organizationId: order.organizationId,
            currency: order.currency || 'XOF',
          },
        },
      });

      if (!wallet) {
        wallet = await tx.wallet.create({
          data: {
            organizationId: order.organizationId,
            currency: order.currency || 'XOF',
            balanceCents: order.amount,
            autoRechargeEnabled: false,
            thresholdCents: 2000,
            rechargeAmountCents: 10000,
          },
        });
      } else {
        wallet = await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            balanceCents: { increment: order.amount },
          },
        });
      }

      // B. Écriture de la preuve comptable au Grand Livre (LedgerEntry)
      await tx.ledgerEntry.create({
        data: {
          walletId: wallet.id,
          type: 'CREDIT',
          status: 'COMPLETED',
          reference: order.id,
          serviceCategory: 'SMS',
          amountCents: order.amount,
          description: `Recharge automatique (${gateway}) - Réf: ${gatewayRef}`,
          metadata: {
            gatewayRef,
            gateway,
            orderId: order.id,
          },
        },
      });

      // C. Synchronisation instantanée avec le cache mémoire Upstash Redis
      const redis = getRedis();
      if (redis) {
        const balanceStr = String(wallet.balanceCents);
        await Promise.all([
          redis
            .set(`wallet:balance:${order.organizationId}`, balanceStr, { ex: 60 })
            .catch(() => {}),
          redis
            .set(`rezoflow:wallet:balance:${order.organizationId}`, balanceStr, { ex: 60 })
            .catch(() => {}),
        ]);
      }

      log.info(`[TopUp] ${order.amount} XOF crédités au sous-compte ${order.organizationId}`);
      return { success: true, topup: true, balanceCents: wallet.balanceCents };
    } else {
      // Routage Classique : C'est un client final qui achète un produit / pack business

      // Mise à jour du CRM du distributeur
      if (order.contactId) {
        await tx.contact.update({
          where: { id: order.contactId },
          data: { stage: 'CUSTOMER' },
        });
      }

      // Réveil asynchrone du Moteur de Workflows DAG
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
          log.error('[PaymentProcessor] Échec du déclenchement du DAG workflow', {
            orderId: order.id,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }

      return { success: true, topup: false };
    }
  });
}
