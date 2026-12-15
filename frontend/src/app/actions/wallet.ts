'use server';

import { prisma } from '@/lib/server/prisma';
import {
  getOrCreateWallet,
  getWalletStatement,
  DEFAULT_SERVICE_PRICING,
} from '@/lib/syncrolum/billing/wallet';
import { revalidatePath } from 'next/cache';
import { requireActionOrg } from '@/lib/server/tenant/action-org';

export interface WalletOverviewData {
  wallet: {
    id: string;
    organizationId: string;
    balanceCents: number;
    formattedBalance: string;
    currency: string;
    autoRechargeEnabled: boolean;
    thresholdCents: number;
    rechargeAmountCents: number;
  };
  transactions: Array<{
    id: string;
    type: 'CREDIT' | 'DEBIT';
    serviceCategory: string;
    amountCents: number;
    formattedAmount: string;
    description: string;
    createdAt: string;
  }>;
  pricing: typeof DEFAULT_SERVICE_PRICING;
}

/**
 * Récupère l'état complet du portefeuille virtuel et l'historique comptable
 */
export async function fetchWalletOverview(
  requestedOrgId: string,
): Promise<{ success: boolean; data?: WalletOverviewData; error?: string }> {
  try {
    if (!requestedOrgId) {
      return { success: false, error: "Identifiant d'organisation requis." };
    }
    const { organizationId } = await requireActionOrg(requestedOrgId);

    const { wallet, transactions } = await getWalletStatement(organizationId, 50);

    const formattedBalance = `${(wallet.balanceCents / 100).toLocaleString('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })} ${wallet.currency}`;

    const formattedTransactions = transactions.map((t) => ({
      id: t.id,
      type: t.type as 'CREDIT' | 'DEBIT',
      serviceCategory: t.serviceCategory || 'GENERIC',
      amountCents: t.amountCents,
      formattedAmount: `${t.type === 'CREDIT' ? '+' : '-'}${(t.amountCents / 100).toLocaleString('fr-FR')} ${wallet.currency}`,
      description: t.description || '',
      createdAt: t.createdAt.toISOString(),
    }));

    return {
      success: true,
      data: {
        wallet: {
          id: wallet.id,
          organizationId: wallet.organizationId,
          balanceCents: wallet.balanceCents,
          formattedBalance,
          currency: wallet.currency,
          autoRechargeEnabled: wallet.autoRechargeEnabled,
          thresholdCents: wallet.thresholdCents,
          rechargeAmountCents: wallet.rechargeAmountCents,
        },
        transactions: formattedTransactions,
        pricing: DEFAULT_SERVICE_PRICING,
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erreur lors de la lecture du portefeuille.';
    return { success: false, error: msg };
  }
}

/**
 * Met à jour les paramètres d'auto-recharge du portefeuille
 */
export async function updateWalletAutoRecharge(
  requestedOrgId: string,
  settings: {
    autoRechargeEnabled: boolean;
    thresholdCents: number;
    rechargeAmountCents: number;
  },
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!requestedOrgId) {
      return { success: false, error: "Identifiant d'organisation requis." };
    }
    const { organizationId } = await requireActionOrg(requestedOrgId);

    if (settings.thresholdCents < 100) {
      return { success: false, error: "Le seuil d'alerte doit être d'au moins 100 centimes." };
    }

    if (settings.rechargeAmountCents < 500) {
      return { success: false, error: "Le montant de recharge doit être d'au moins 500 centimes." };
    }

    const wallet = await getOrCreateWallet(organizationId);

    await prisma.wallet.update({
      where: { id: wallet.id },
      data: {
        autoRechargeEnabled: settings.autoRechargeEnabled,
        thresholdCents: settings.thresholdCents,
        rechargeAmountCents: settings.rechargeAmountCents,
      },
    });

    revalidatePath('/app/settings');
    revalidatePath('/app/agency-billing');

    return { success: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Impossible de mettre à jour l'auto-recharge.";
    return { success: false, error: msg };
  }
}

/**
 * Recharge (Top-Up) du portefeuille virtuel.
 *
 * Désactivée tant qu'aucun paiement réel n'est branché : l'ancienne version
 * créditait le portefeuille immédiatement, sans encaisser l'argent (Wave,
 * Orange Money, MTN ou carte n'étaient jamais appelés). N'importe quel membre
 * pouvait donc se créditer gratuitement des SMS ou services payants.
 *
 * Une recharge payée doit créer une commande de recharge (productId TOPUP)
 * puis rediriger vers la passerelle : le webhook de paiement crédite ensuite
 * le portefeuille (processOrderPaymentSuccess), une fois l'argent reçu.
 */
export async function topUpWallet(params: {
  organizationId: string;
  amountCents: number;
  paymentMethod: 'WAVE' | 'ORANGE_MONEY' | 'MTN_MOMO' | 'STRIPE';
  phoneNumber?: string | undefined;
}): Promise<{
  success: boolean;
  newBalanceCents?: number;
  formattedNewBalance?: string;
  error?: string;
}> {
  try {
    if (!params.organizationId) {
      return { success: false, error: "Identifiant d'organisation manquant." };
    }
    // Contrôle d'accès conservé : seul un membre de l'organisation reçoit le message.
    await requireActionOrg(params.organizationId);

    return {
      success: false,
      error:
        "La recharge en ligne n'est pas encore disponible. Contacte le support pour recharger ton portefeuille.",
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Échec lors du rechargement du portefeuille.';
    return { success: false, error: msg };
  }
}
