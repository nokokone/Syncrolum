'use server';

import { prisma } from '@/lib/server/prisma';
import {
  getOrCreateWallet,
  getWalletStatement,
  creditWallet,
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
 * Effectue une recharge (Top-Up) du portefeuille virtuel via Mobile Money ou Carte Bancaire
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
    const { amountCents, paymentMethod, phoneNumber } = params;

    if (!params.organizationId) {
      return { success: false, error: "Identifiant d'organisation manquant." };
    }
    const { organizationId } = await requireActionOrg(params.organizationId);

    if (amountCents < 500) {
      return { success: false, error: 'Le montant minimum de recharge est de 500 centimes.' };
    }

    // Crédit atomique et immuable dans le Grand Livre (Ledger)
    const result = await creditWallet({
      organizationId,
      amountCents,
      description: `Recharge prépayée via ${paymentMethod}${phoneNumber ? ` (${phoneNumber})` : ''}`,
      serviceCategory: 'SMS',
      metadata: {
        paymentMethod,
        phoneNumber,
        timestamp: new Date().toISOString(),
      },
    });

    revalidatePath('/app/settings');
    revalidatePath('/app/agency-billing');

    return {
      success: true,
      newBalanceCents: result.newBalanceCents,
      formattedNewBalance: `${(result.newBalanceCents / 100).toLocaleString('fr-FR')} XOF`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Échec lors du rechargement du portefeuille.';
    return { success: false, error: msg };
  }
}
