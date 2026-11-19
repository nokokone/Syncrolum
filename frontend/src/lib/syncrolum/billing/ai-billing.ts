import {
  checkAndDebitWallet,
  calculateServiceCost,
  creditWallet,
  WalletFundsExhaustedError,
} from './wallet';
import { log } from '@/lib/server/observability/log';

export interface AiTextExecutionOptions {
  organizationId: string;
  prompt: string;
  model?: string | undefined;
  maxTokens?: number | undefined;
  description?: string | undefined;
  markupMultiplier?: number | undefined;
}

export interface AiTextExecutionResult<T> {
  result: T;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  billedCents: number;
  providerCostCents: number;
  syncrolumProfitCents: number;
  remainingBalanceCents?: number | undefined;
  ledgerEntryId?: string | undefined;
}

/**
 * Estime le nombre de tokens pour un prompt textuel (règle standard ~4 caractères = 1 token)
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
}

/**
 * Exécute un appel d'Intelligence Artificielle (LLM) sous contrôle de facturation SaaS.
 * 1. Estime ou pré-réserve les fonds selon le coût estimé (prompt + maxTokens).
 * 2. Exécute l'appel LLM auprès du fournisseur (Claude, DeepSeek, GPT).
 * 3. Ajuste le débit au nombre exact de tokens consommés.
 */
export async function executeAiWithBilling<T>(
  options: AiTextExecutionOptions,
  callProvider: () => Promise<{ response: T; usage?: { promptTokens?: number; completionTokens?: number; totalTokens?: number } }>,
): Promise<AiTextExecutionResult<T>> {
  const {
    organizationId,
    prompt,
    model = 'claude-3-5-sonnet',
    maxTokens = 1000,
    description = 'Génération IA Copilot',
    markupMultiplier,
  } = options;

  // 1. Estimation préalable des tokens
  const estimatedPromptTokens = estimateTokens(prompt);
  const estimatedTotalTokens = estimatedPromptTokens + maxTokens;
  const estimatedUnits = Math.max(1, Math.ceil(estimatedTotalTokens / 1000));
  const estimatedCost = calculateServiceCost('AI_TEXT', estimatedUnits, { markupMultiplier });

  // 2. Débit de pré-réservation atomique pour éviter tout découvert
  const reservation = await checkAndDebitWallet({
    organizationId,
    serviceCategory: 'AI_TEXT',
    amountCents: estimatedCost.billedCents,
    description: `${description} [Pré-réservation ~${estimatedTotalTokens} tokens]`,
    metadata: {
      model,
      estimatedTokens: estimatedTotalTokens,
      providerCostCents: estimatedCost.providerCostCents,
    },
  });

  if (!reservation.success) {
    throw new WalletFundsExhaustedError(
      organizationId,
      estimatedCost.billedCents,
      0,
      'AI_TEXT',
    );
  }

  try {
    // 3. Appel du LLM
    const { response, usage } = await callProvider();

    const actualPromptTokens = usage?.promptTokens ?? estimatedPromptTokens;
    const actualCompletionTokens = usage?.completionTokens ?? Math.min(maxTokens, 300);
    const actualTotalTokens = usage?.totalTokens ?? (actualPromptTokens + actualCompletionTokens);

    // 4. Calcul du coût réel effectif
    const actualUnits = Math.max(1, Math.ceil(actualTotalTokens / 1000));
    const actualCost = calculateServiceCost('AI_TEXT', actualUnits, { markupMultiplier });

    // 5. Ajustement / Remboursement de l'excédent réservé
    const differenceCents = estimatedCost.billedCents - actualCost.billedCents;
    if (differenceCents > 0) {
      await creditWallet({
        organizationId,
        amountCents: differenceCents,
        description: `Ajustement solde IA : consommation réelle de ${actualTotalTokens} tokens`,
        serviceCategory: 'AI_TEXT',
        metadata: {
          originalReservationId: reservation.ledgerEntryId,
          actualTokens: actualTotalTokens,
          model,
        },
      });
    }

    const netBilledCents = actualCost.billedCents;
    const netProviderCost = actualCost.providerCostCents;

    return {
      result: response,
      totalTokens: actualTotalTokens,
      promptTokens: actualPromptTokens,
      completionTokens: actualCompletionTokens,
      billedCents: netBilledCents,
      providerCostCents: netProviderCost,
      syncrolumProfitCents: netBilledCents - netProviderCost,
      remainingBalanceCents: (reservation.balanceRemainingCents ?? 0) + Math.max(0, differenceCents),
      ledgerEntryId: reservation.ledgerEntryId,
    };
  } catch (err) {
    // En cas d'erreur de l'opérateur IA, remboursement intégral de la pré-réservation
    log.error('Échec de la requête IA, remboursement intégral effectué', {
      organizationId,
      model,
      err: err instanceof Error ? err.message : String(err),
    });

    await creditWallet({
      organizationId,
      amountCents: estimatedCost.billedCents,
      description: `Remboursement intégral suite à incident fournisseur IA (${model})`,
      serviceCategory: 'AI_TEXT',
      metadata: { originalReservationId: reservation.ledgerEntryId },
    }).catch((refundErr) => {
      log.error('Échec critique du remboursement IA', { refundErr, organizationId });
    });

    throw err;
  }
}

/**
 * Exécute une génération d'image IA (DALL-E 3 / Flux) sous facturation SaaS.
 */
export async function executeAiImageWithBilling<T>(
  options: {
    organizationId: string;
    imageCount?: number;
    prompt: string;
    description?: string;
  },
  callProvider: () => Promise<T>,
): Promise<{
  result: T;
  billedCents: number;
  providerCostCents: number;
  syncrolumProfitCents: number;
}> {
  const { organizationId, imageCount = 1, description = 'Génération Image IA' } = options;
  const cost = calculateServiceCost('AI_IMAGE', imageCount);

  const debit = await checkAndDebitWallet({
    organizationId,
    serviceCategory: 'AI_IMAGE',
    amountCents: cost.billedCents,
    description: `${description} (${imageCount} image${imageCount > 1 ? 's' : ''})`,
    metadata: {
      imageCount,
      prompt: options.prompt.slice(0, 100),
      providerCostCents: cost.providerCostCents,
    },
  });

  if (!debit.success) {
    throw new WalletFundsExhaustedError(
      organizationId,
      cost.billedCents,
      0,
      'AI_IMAGE',
    );
  }

  try {
    const result = await callProvider();
    return {
      result,
      billedCents: cost.billedCents,
      providerCostCents: cost.providerCostCents,
      syncrolumProfitCents: cost.billedCents - cost.providerCostCents,
    };
  } catch (err) {
    // Remboursement immédiat en cas d'échec
    await creditWallet({
      organizationId,
      amountCents: cost.billedCents,
      description: `Remboursement suite à échec de génération d'image IA`,
      serviceCategory: 'AI_IMAGE',
      metadata: { originalReservationId: debit.ledgerEntryId },
    });
    throw err;
  }
}
