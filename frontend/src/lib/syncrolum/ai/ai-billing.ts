import { prisma } from '@/lib/server/prisma';
import { incrementUsage } from '@/lib/server/usage';

export interface RecordAiBillingParams {
  organizationId: string;
  modelId?: string;
  promptTokens: number;
  completionTokens: number;
  latencyMs?: number;
  description?: string;
}

export interface RecordAiBillingResult {
  success: boolean;
  billedCents: number;
  billedXof: number;
  totalTokens: number;
  usageLogId?: string;
}

/**
 * Persistance & Facturation XOF Transparente :
 * 1. Enregistre la consommation exacte dans `AiUsageLog`
 * 2. Débite le solde du `Wallet` XOF de l'organisation
 * 3. Crée une trace comptable immuable dans `LedgerEntry`
 */
export async function recordAiUsageAndDebitWallet(
  params: RecordAiBillingParams,
): Promise<RecordAiBillingResult> {
  const {
    organizationId,
    modelId = 'gemini-2.0-flash-001',
    promptTokens,
    completionTokens,
    latencyMs = 0,
    description = 'Inférence Syncrolum Ask AI',
  } = params;

  const totalTokens = Math.max(1, promptTokens + completionTokens);
  // Facturation transparente en centimes XOF :
  // 1 token = 0.2 centime XOF (ex: 1 000 tokens = 200 centimes = 2 XOF)
  // Coût fournisseur estimé : 0.05 centime XOF / token
  const billedCents = Math.max(1, Math.round(totalTokens * 0.2));
  const providerCostCents = Math.max(1, Math.round(totalTokens * 0.05));

  try {
    // 1. Journalisation dans AiUsageLog
    const usageLog = await prisma.aiUsageLog.create({
      data: {
        organizationId,
        modelId,
        promptTokens,
        completionTokens,
        providerCostCents,
        billedCents,
        latencyMs,
      },
    });

    // 2. Débit atomique sur le Wallet XOF de l'organisation
    let wallet = await prisma.wallet.findFirst({
      where: { organizationId, currency: 'XOF' },
    });

    if (!wallet) {
      wallet = await prisma.wallet.create({
        data: {
          organizationId,
          currency: 'XOF',
          balanceCents: 500000, // 5 000 XOF de bienvenue
        },
      });
    }

    if (billedCents > 0) {
      await prisma.wallet.update({
        where: { id: wallet.id },
        data: {
          balanceCents: { decrement: billedCents },
        },
      });

      await prisma.ledgerEntry.create({
        data: {
          walletId: wallet.id,
          type: 'DEBIT',
          amountCents: billedCents,
          status: 'COMPLETED',
          serviceCategory: 'AI_TEXT',
          description: `${description} (${totalTokens} tokens)`,
          metadata: {
            usageLogId: usageLog.id,
            promptTokens,
            completionTokens,
            billedXof: billedCents / 100,
          },
        },
      });
    }

    // V5.5 §F-C1 — per-tenant usage counter: ai_tokens += totalTokens.
    // AiUsageLog already stores rich rows per-call; OrganizationUsage is
    // the aggregated counter the admin dashboard / cost reports read.
    void incrementUsage(organizationId, 'ai_tokens', totalTokens);

    return {
      success: true,
      billedCents,
      billedXof: billedCents / 100,
      totalTokens,
      usageLogId: usageLog.id,
    };
  } catch (err) {
    console.error('[AI Billing] Échec de la facturation Wallet:', err);
    return {
      success: false,
      billedCents: 0,
      billedXof: 0,
      totalTokens,
    };
  }
}
