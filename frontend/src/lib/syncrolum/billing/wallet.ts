import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';
import type { ServiceType, Wallet, LedgerEntry, Prisma } from '@prisma/client';

export class WalletFundsExhaustedError extends Error {
  public code = 'PAUSED_FUNDS_EXHAUSTED';
  constructor(
    public organizationId: string,
    public requiredCents: number,
    public balanceCents: number,
    public service: ServiceType,
  ) {
    super(
      `Solde insuffisant pour exécuter ${service}. Requis: ${requiredCents} centimes, disponible: ${balanceCents} centimes.`,
    );
    this.name = 'WalletFundsExhaustedError';
  }
}

export interface ServicePricingRule {
  providerBaseCents: number; // Coût de gros fournisseur
  defaultMarkup: number; // Multiplicateur de marge (ex: 3x)
  unitName: string; // "segment", "1000_tokens", "email"
}

export interface ServicePricingOptions {
  markupMultiplier?: number | undefined;
  customBaseCents?: number | undefined;
  model?: string | undefined;
  country?: string | undefined;
}

// Grille tarifaire de gros et marges Syncrolum SaaS Mode
export const DEFAULT_SERVICE_PRICING: Record<ServiceType, ServicePricingRule> = {
  SMS: {
    providerBaseCents: 20, // 20 XOF le segment SMS
    defaultMarkup: 3.0, // x3 = 60 XOF facturé (40 XOF marge brute)
    unitName: 'segment',
  },
  EMAIL: {
    providerBaseCents: 1, // 1 XOF par email
    defaultMarkup: 3.0, // x3 = 3 XOF facturé
    unitName: 'email',
  },
  AI_TEXT: {
    providerBaseCents: 5, // 5 XOF par tranche de 1000 tokens (DeepSeek/Claude)
    defaultMarkup: 3.0, // x3 = 15 XOF facturé
    unitName: '1k_tokens',
  },
  AI_IMAGE: {
    providerBaseCents: 250, // 250 XOF par image générée
    defaultMarkup: 2.0, // x2 = 500 XOF facturé
    unitName: 'image',
  },
  WHATSAPP: {
    providerBaseCents: 35, // 35 XOF la conversation
    defaultMarkup: 2.5, // x2.5 = 87.5 XOF facturé
    unitName: 'conversation',
  },
};

/**
 * Calcule le coût facturable d'un service avec application de la marge SaaS
 */
export function calculateServiceCost(
  service: ServiceType,
  rawUnits: number,
  options?: ServicePricingOptions,
): {
  providerCostCents: number;
  billedCents: number;
  markupMultiplier: number;
  units: number;
} {
  const rule = DEFAULT_SERVICE_PRICING[service];
  const markup = options?.markupMultiplier ?? rule.defaultMarkup;
  const baseCost = options?.customBaseCents ?? rule.providerBaseCents;

  const totalProviderCost = Math.ceil(baseCost * rawUnits);
  const totalBilled = Math.ceil(totalProviderCost * markup);

  return {
    providerCostCents: totalProviderCost,
    billedCents: totalBilled,
    markupMultiplier: markup,
    units: rawUnits,
  };
}

/**
 * Récupère ou instancie le portefeuille virtuel (Wallet) d'une organisation
 */
export async function getOrCreateWallet(
  organizationId: string,
  currency: string = 'XOF',
  db: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<Wallet> {
  const existing = await db.wallet.findUnique({
    where: {
      organizationId_currency: {
        organizationId,
        currency,
      },
    },
  });

  if (existing) return existing;

  return db.wallet.create({
    data: {
      organizationId,
      currency,
      balanceCents: 0,
      autoRechargeEnabled: false,
      thresholdCents: 2000,
      rechargeAmountCents: 10000,
    },
  });
}

/**
 * Vérifie le solde et débite le portefeuille de manière atomique (PostgreSQL concurrency-safe).
 * Si le solde est insuffisant, l'opération est refusée sans modifier le solde.
 */
export async function checkAndDebitWallet(params: {
  organizationId: string;
  serviceCategory: ServiceType;
  amountCents: number;
  description: string;
  metadata?: Record<string, unknown>;
}): Promise<{
  success: boolean;
  balanceRemainingCents?: number;
  ledgerEntryId?: string;
  error?: string;
  autoRechargeTriggered?: boolean;
}> {
  const { organizationId, serviceCategory, amountCents, description, metadata } = params;

  if (amountCents <= 0) {
    return { success: true };
  }

  // 1. Assurer l'existence du Wallet
  const wallet = await getOrCreateWallet(organizationId);

  // 2. Débit atomique sous condition balanceCents >= amountCents (évite tout solde négatif)
  const result = await prisma
    .$transaction(async (tx) => {
      const updated = await tx.wallet.updateMany({
        where: {
          id: wallet.id,
          balanceCents: { gte: amountCents },
        },
        data: {
          balanceCents: { decrement: amountCents },
        },
      });

      if (updated.count === 0) {
        // Solde insuffisant : lecture du solde actuel pour le message d'erreur
        const current = await tx.wallet.findUnique({ where: { id: wallet.id } });
        const currentBalance = current?.balanceCents ?? 0;
        throw new WalletFundsExhaustedError(
          organizationId,
          amountCents,
          currentBalance,
          serviceCategory,
        );
      }

      // 3. Écriture immuable dans le Grand Livre (Ledger)
      const ledger = await tx.ledgerEntry.create({
        data: {
          walletId: wallet.id,
          type: 'DEBIT',
          status: 'COMPLETED',
          serviceCategory,
          amountCents,
          description,
          ...(metadata !== undefined ? { metadata: metadata as Prisma.InputJsonValue } : {}),
        },
      });

      const refreshed = await tx.wallet.findUniqueOrThrow({ where: { id: wallet.id } });

      return {
        balanceRemainingCents: refreshed.balanceCents,
        ledgerEntryId: ledger.id,
        wallet: refreshed,
      };
    })
    .catch((err) => {
      if (err instanceof WalletFundsExhaustedError) {
        return { error: err.message, exhausted: true, currentBalance: err.balanceCents };
      }
      throw err;
    });

  if ('error' in result && result.exhausted) {
    log.warn('Tentative de débit sur portefeuille épuisé', {
      organizationId,
      serviceCategory,
      requiredCents: amountCents,
      availableCents: result.currentBalance,
    });
    return {
      success: false,
      error: result.error,
    };
  }

  const successResult = result as {
    balanceRemainingCents: number;
    ledgerEntryId: string;
    wallet: Wallet;
  };

  // 4. Déclenchement de l'auto-recharge si le seuil est franchi
  let autoRechargeTriggered = false;
  if (
    successResult.wallet.autoRechargeEnabled &&
    successResult.wallet.balanceCents <= successResult.wallet.thresholdCents
  ) {
    autoRechargeTriggered = true;
    log.info("Seuil d'auto-recharge franchi", {
      organizationId,
      currentBalance: successResult.wallet.balanceCents,
      threshold: successResult.wallet.thresholdCents,
      rechargeAmount: successResult.wallet.rechargeAmountCents,
    });
  }

  return {
    success: true,
    balanceRemainingCents: successResult.balanceRemainingCents,
    ledgerEntryId: successResult.ledgerEntryId,
    autoRechargeTriggered,
  };
}

export const debitWalletAtomically = checkAndDebitWallet;

/**
 * Crédite le portefeuille d'une organisation (Recharge / Top-Up).
 *
 * Avec `tx` (client de transaction Prisma), le crédit s'exécute dans la
 * transaction de l'appelant : il est validé ou annulé avec elle (cas des
 * webhooks de paiement). Sans `tx`, il ouvre sa propre transaction.
 */
export async function creditWallet(
  params: {
    organizationId: string;
    amountCents: number;
    description: string;
    serviceCategory?: ServiceType;
    metadata?: Record<string, unknown>;
  },
  tx?: Prisma.TransactionClient | typeof prisma,
): Promise<{
  success: boolean;
  newBalanceCents: number;
  ledgerEntryId: string;
}> {
  const { organizationId, amountCents, description, serviceCategory = 'SMS', metadata } = params;

  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    throw new Error('Le montant de crédit doit être un entier supérieur à 0.');
  }

  if (tx) {
    const wallet = await getOrCreateWallet(organizationId, 'XOF', tx);
    return applyCredit(tx, wallet.id);
  }

  const wallet = await getOrCreateWallet(organizationId);
  return prisma.$transaction((innerTx) => applyCredit(innerTx, wallet.id));

  async function applyCredit(
    db: Prisma.TransactionClient | typeof prisma,
    walletId: string,
  ): Promise<{ success: boolean; newBalanceCents: number; ledgerEntryId: string }> {
    const updatedWallet = await db.wallet.update({
      where: { id: walletId },
      data: {
        balanceCents: { increment: amountCents },
      },
    });

    const ledger = await db.ledgerEntry.create({
      data: {
        walletId,
        type: 'CREDIT',
        status: 'COMPLETED',
        serviceCategory,
        amountCents,
        description,
        ...(metadata !== undefined ? { metadata: metadata as Prisma.InputJsonValue } : {}),
      },
    });

    log.info('Portefeuille crédité avec succès', {
      organizationId,
      amountCents,
      newBalanceCents: updatedWallet.balanceCents,
    });

    return {
      success: true,
      newBalanceCents: updatedWallet.balanceCents,
      ledgerEntryId: ledger.id,
    };
  }
}

/**
 * Récupère le relevé comptable et l'état du portefeuille
 */
export async function getWalletStatement(
  organizationId: string,
  limit: number = 50,
): Promise<{
  wallet: Wallet;
  transactions: LedgerEntry[];
}> {
  const wallet = await getOrCreateWallet(organizationId);
  const transactions = await prisma.ledgerEntry.findMany({
    where: { walletId: wallet.id },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  return { wallet, transactions };
}
