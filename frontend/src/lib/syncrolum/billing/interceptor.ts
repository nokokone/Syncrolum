import {
  checkAndDebitWallet,
  calculateServiceCost,
  WalletFundsExhaustedError,
} from './wallet';
import type { ServiceType } from '@prisma/client';

export interface BillingExecutionResult<T> {
  result: T;
  billedCents: number;
  providerCostCents: number;
  syncrolumProfitCents: number;
  remainingBalanceCents: number;
  ledgerEntryId?: string | undefined;
}

/**
 * Intercepteur de facturation unifié (Rebilling Middleware).
 * Débite le portefeuille en amont de l'appel opérateur et enregistre la marge brute.
 */
export async function executeWithBilling<T>(params: {
  organizationId: string;
  serviceCategory: ServiceType;
  units: number;
  description: string;
  metadata?: Record<string, unknown> | undefined;
  markupMultiplier?: number | undefined;
  action: () => Promise<T>;
}): Promise<BillingExecutionResult<T>> {
  const {
    organizationId,
    serviceCategory,
    units,
    description,
    metadata = {},
    markupMultiplier,
    action,
  } = params;

  // 1. Calcul économique de la marge
  const cost = calculateServiceCost(serviceCategory, units, { markupMultiplier });

  // 2. Débit atomique préalable
  const debitRes = await checkAndDebitWallet({
    organizationId,
    serviceCategory,
    amountCents: cost.billedCents,
    description,
    metadata: {
      ...metadata,
      providerCostCents: cost.providerCostCents,
      markupMultiplier: cost.markupMultiplier,
      units: cost.units,
      syncrolumProfitCents: cost.billedCents - cost.providerCostCents,
    },
  });

  if (!debitRes.success) {
    throw new WalletFundsExhaustedError(
      organizationId,
      cost.billedCents,
      0,
      serviceCategory,
    );
  }

  // 3. Exécution de l'action opérateur externe (Twilio, Orange SMS, OpenRouter, Resend)
  const result = await action();

  return {
    result,
    billedCents: cost.billedCents,
    providerCostCents: cost.providerCostCents,
    syncrolumProfitCents: cost.billedCents - cost.providerCostCents,
    remainingBalanceCents: debitRes.balanceRemainingCents ?? 0,
    ledgerEntryId: debitRes.ledgerEntryId,
  };
}
