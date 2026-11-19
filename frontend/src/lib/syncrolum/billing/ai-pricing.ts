/**
 * Syncrolum AI Operating Engine — Configuration de Refacturation à l'Usage (RebillingEngine)
 *
 * Pilote le Pre-Flight (vérification de solde avant appel) et le Post-Flight
 * (débit exact via debitWalletAtomically et écriture dans AiUsageLog).
 *
 * Base de calcul : 1 USD = 600 XOF (taux tampon incluant frais de change/OpenRouter).
 * Arrondi systématique : Math.ceil() pour intégrité stricte des entiers XOF (Wallet).
 */

export const AI_PRICING_XOF = {
  USD_TO_XOF_RATE: 600,
  PREFLIGHT_MIN_BALANCE_XOF: 50, // Solde minimum requis pour autoriser un appel IA

  LLM_TIERS: {
    FAST: {
      providerCostPer1kTokensXof: 0.1,
      markupMultiplier: 4,
      minChargeXof: 2,
    },
    PREMIUM: {
      providerCostPer1kTokensXof: 2.0,
      markupMultiplier: 3.5,
      minChargeXof: 10,
    },
  },

  INGESTION_FIXED_XOF: {
    OCR_PER_PAGE: 5,
    WEB_URL: 5,
    YOUTUBE_TRANSCRIPT: 10,
    AUDIO_PER_MINUTE: 15,
    EMBEDDING_MIN_CHARGE: 1,
  },
} as const;

export type LlmPricingTier = keyof typeof AI_PRICING_XOF.LLM_TIERS;

/**
 * Détecte si un identifiant de modèle LLM relève du tier FAST ou PREMIUM
 */
export function detectModelTier(modelId: string): LlmPricingTier {
  const m = (modelId || '').toLowerCase();
  if (
    m.includes('sonnet') ||
    m.includes('claude-3') ||
    m.includes('mistral-large') ||
    m.includes('gemini-1.5-pro') ||
    m.includes('gemini-2.0-pro') ||
    m.includes('gpt-4') ||
    m.includes('r1')
  ) {
    return 'PREMIUM';
  }
  return 'FAST';
}

/**
 * Calcule le coût fournisseur estimé et le montant exact facturé au sous-compte (en entiers XOF)
 */
export function calculateLlmChargeXof(
  totalTokens: number,
  tier: keyof typeof AI_PRICING_XOF.LLM_TIERS,
): { providerCostXof: number; billedXof: number } {
  const cfg = AI_PRICING_XOF.LLM_TIERS[tier];
  const providerCostXof = Math.ceil((totalTokens / 1000) * cfg.providerCostPer1kTokensXof);
  const rawBilled = Math.ceil(providerCostXof * cfg.markupMultiplier);
  return {
    providerCostXof,
    billedXof: Math.max(cfg.minChargeXof, rawBilled),
  };
}
