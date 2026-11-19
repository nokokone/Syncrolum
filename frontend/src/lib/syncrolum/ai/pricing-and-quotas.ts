/**
 * Syncrolum AI Operating Engine — Grille de Refacturation à l'Usage & Quotas par Plan
 *
 * Base de calcul : 1 USD = 600 XOF (taux tampon incluant frais de change/OpenRouter).
 * Arrondi systématique : Math.ceil() pour intégrité stricte des entiers XOF (Wallet).
 */

import { prisma } from '@/lib/server/prisma';
import {
  AI_PRICING_XOF,
  calculateLlmChargeXof,
  detectModelTier,
  type LlmPricingTier,
} from '@/lib/syncrolum/billing/ai-pricing';

export {
  AI_PRICING_XOF,
  calculateLlmChargeXof,
  detectModelTier,
  type LlmPricingTier,
};

export const USD_TO_XOF = AI_PRICING_XOF.USD_TO_XOF_RATE;

export type LlmTier = LlmPricingTier;

export interface PlanAiQuotaConfig {
  planName: string;
  maxActiveAgents: number;
  allowedModelTiers: LlmTier[];
  maxKnowledgeFolders: number;
  maxStorageBytes: number;
  maxFileSizeBytes: number;
  includedOcrPagesPerMonth: number;
  monthlyFreeCreditXof: number;
  analyticsLevel: 'BASIC' | 'FULL' | 'ADVANCED_CSV';
}

/**
 * 1. Grille de Refacturation à l'Usage (Rebilling Wallet)
 * Multiplicateurs de x3.5 à x4 sur les coûts de gros API avec planchers minimums.
 */
export const AI_REBILLING_RULES = {
  // LLM Rapide (Support, FAQ, Qualification) : Gemini 2.0 Flash, DeepSeek Chat (~0,15 $ / 1M tokens = ~90 XOF)
  LLM_FAST: {
    multiplier: 4.0,
    tokensPerXof: 2500, // 1 XOF / 2 500 tokens
    minXofPerResponse: 2, // Plancher minimum de 2 XOF par réponse
    marginEstimate: 0.75,
  },
  // LLM Premium (Closing, Raisonnement, Copywriting) : Claude Sonnet, Mistral Large, Gemini Pro (~3,00 $ / 1M tokens = ~1 800 XOF)
  LLM_PREMIUM: {
    multiplier: 3.5,
    xofPer1kTokens: 7, // 7 XOF / 1 000 tokens
    minXofPerResponse: 10, // Plancher minimum de 10 XOF par réponse
    marginEstimate: 0.71,
  },
  // Embeddings RAG (Indexation & Recherche) : text-embedding-004 (~0,025 $ / 1M tokens = ~15 XOF)
  EMBEDDINGS_RAG: {
    multiplier: 4.0,
    tokensPerXof: 15000, // 1 XOF / 15 000 tokens (~1 XOF par doc de 10 pages)
    minXof: 1,
    marginEstimate: 0.75,
  },
  // OCR / Vision (PDF scannés sans calque texte) : Gemini Vision / Mistral OCR (~0,002 $ / page = ~1,2 XOF)
  OCR_VISION: {
    multiplier: 4.0,
    xofPerPage: 5, // 5 XOF / page scannée
    marginEstimate: 0.76,
  },
  // Web Scraping (URL / Sitemap) : Serveur Vercel + Cheerio
  WEB_SCRAPING: {
    xofPerUrl: 5, // Forfait 5 XOF / URL indexée
    marginEstimate: 0.9,
  },
  // YouTube (Sous-titres natifs) : youtube-transcript
  YOUTUBE_TRANSCRIPT: {
    xofPerVideo: 10, // Forfait 10 XOF / vidéo indexée
    marginEstimate: 0.9,
  },
  // Transcription Audio/Vidéo (MP4 sans sous-titres) : Whisper API / Deepgram (~0,006 $ / min = ~3,6 XOF)
  AUDIO_TRANSCRIPTION: {
    multiplier: 4.0,
    xofPerMinute: 15, // 15 XOF / minute
    marginEstimate: 0.76,
  },
} as const;

/**
 * 2. Quotas & Plafonds par Plan d'Abonnement
 */
export const PLAN_AI_QUOTAS: Record<string, PlanAiQuotaConfig> = {
  STARTER: {
    planName: 'Starter (Distributeur)',
    maxActiveAgents: 1,
    allowedModelTiers: ['FAST'],
    maxKnowledgeFolders: 2,
    maxStorageBytes: 50 * 1024 * 1024, // 50 Mo
    maxFileSizeBytes: 5 * 1024 * 1024, // 5 Mo
    includedOcrPagesPerMonth: 20,
    monthlyFreeCreditXof: 1000,
    analyticsLevel: 'BASIC',
  },
  GROWTH: {
    planName: 'Leader / Pro (Équipe)',
    maxActiveAgents: 4,
    allowedModelTiers: ['FAST', 'PREMIUM'],
    maxKnowledgeFolders: 10,
    maxStorageBytes: 500 * 1024 * 1024, // 500 Mo
    maxFileSizeBytes: 10 * 1024 * 1024, // 10 Mo
    includedOcrPagesPerMonth: 150,
    monthlyFreeCreditXof: 5000,
    analyticsLevel: 'FULL',
  },
  PRO: {
    planName: 'Leader / Pro (Équipe)',
    maxActiveAgents: 4,
    allowedModelTiers: ['FAST', 'PREMIUM'],
    maxKnowledgeFolders: 10,
    maxStorageBytes: 500 * 1024 * 1024, // 500 Mo
    maxFileSizeBytes: 10 * 1024 * 1024, // 10 Mo
    includedOcrPagesPerMonth: 150,
    monthlyFreeCreditXof: 5000,
    analyticsLevel: 'FULL',
  },
  INFINITY: {
    planName: 'Agence / Infinity (Fondateurs)',
    maxActiveAgents: 20, // Plafond technique garanti
    allowedModelTiers: ['FAST', 'PREMIUM'],
    maxKnowledgeFolders: 1000, // Quasi illimité
    maxStorageBytes: 5 * 1024 * 1024 * 1024, // 5 Go
    maxFileSizeBytes: 25 * 1024 * 1024, // 25 Mo (via Outbox)
    includedOcrPagesPerMonth: 1000,
    monthlyFreeCreditXof: 15000,
    analyticsLevel: 'ADVANCED_CSV',
  },
  AGENCY: {
    planName: 'Agence / Infinity (Fondateurs)',
    maxActiveAgents: 20,
    allowedModelTiers: ['FAST', 'PREMIUM'],
    maxKnowledgeFolders: 1000,
    maxStorageBytes: 5 * 1024 * 1024 * 1024,
    maxFileSizeBytes: 25 * 1024 * 1024,
    includedOcrPagesPerMonth: 1000,
    monthlyFreeCreditXof: 15000,
    analyticsLevel: 'ADVANCED_CSV',
  },
};

export class AiPricingEngine {
  /**
   * Identifie si un modèle LLM relève de la catégorie FAST ou PREMIUM
   */
  public static getModelTier(modelId: string): LlmTier {
    return detectModelTier(modelId);
  }

  /**
   * Calcule le coût facturé au Wallet (en XOF entiers arrondis avec Math.ceil)
   * et le coût de gros estimé pour un appel LLM via calculateLlmChargeXof.
   */
  public static calculateLlmCost(
    modelId: string,
    tokensUsed: number,
  ): {
    billedXof: number;
    providerCostEstimatedXof: number;
    tier: LlmTier;
  } {
    const tier = detectModelTier(modelId);
    const { providerCostXof, billedXof } = calculateLlmChargeXof(tokensUsed, tier);
    return {
      billedXof,
      providerCostEstimatedXof: providerCostXof,
      tier,
    };
  }

  /**
   * Calcule le coût de vectorisation RAG
   */
  public static calculateEmbeddingCost(tokens: number): number {
    return Math.max(
      AI_REBILLING_RULES.EMBEDDINGS_RAG.minXof,
      Math.ceil(tokens / AI_REBILLING_RULES.EMBEDDINGS_RAG.tokensPerXof),
    );
  }

  /**
   * Calcule le coût d'OCR pour un PDF scanné
   */
  public static calculateOcrCost(pages: number): number {
    return Math.max(1, Math.ceil(pages * AI_REBILLING_RULES.OCR_VISION.xofPerPage));
  }

  /**
   * Coût forfaitaire d'indexation Web (5 XOF / URL)
   */
  public static getWebScrapingCost(urlCount: number = 1): number {
    return Math.max(1, urlCount * AI_REBILLING_RULES.WEB_SCRAPING.xofPerUrl);
  }

  /**
   * Coût forfaitaire d'indexation vidéo YouTube (10 XOF / vidéo)
   */
  public static getYoutubeCost(videoCount: number = 1): number {
    return Math.max(1, videoCount * AI_REBILLING_RULES.YOUTUBE_TRANSCRIPT.xofPerVideo);
  }

  /**
   * Coût de transcription audio/vidéo (15 XOF / minute)
   */
  public static getAudioTranscriptionCost(minutes: number): number {
    return Math.max(1, Math.ceil(minutes * AI_REBILLING_RULES.AUDIO_TRANSCRIPTION.xofPerMinute));
  }
}

/**
 * 3. Guard de Quotas & Plafonds
 */
export class QuotaGuard {
  public static getQuota(plan: string | null | undefined): PlanAiQuotaConfig {
    const normalized = (plan || 'STARTER').toUpperCase().trim();
    return PLAN_AI_QUOTAS[normalized] || PLAN_AI_QUOTAS.STARTER!;
  }

  /**
   * Vérifie si l'organisation peut activer un agent supplémentaire
   */
  public static async assertCanCreateOrActivateAgent(
    organizationId: string,
    currentAgentId?: string,
  ): Promise<{ allowed: boolean; reason?: string }> {
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { plan: true },
    });
    const quota = this.getQuota(org?.plan);

    const activeCount = await prisma.aiAgent.count({
      where: {
        organizationId,
        isActive: true,
        ...(currentAgentId ? { id: { not: currentAgentId } } : {}),
      },
    });

    if (activeCount >= quota.maxActiveAgents) {
      return {
        allowed: false,
        reason: `Limite de ${quota.maxActiveAgents} agent(s) actif(s) atteinte pour votre plan ${quota.planName}. Passez au plan supérieur pour en débloquer davantage.`,
      };
    }

    return { allowed: true };
  }

  /**
   * Vérifie si le modèle LLM est autorisé sur le plan de l'organisation
   */
  public static async assertCanUseModel(
    organizationId: string,
    modelId: string,
  ): Promise<{ allowed: boolean; reason?: string }> {
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { plan: true },
    });
    const quota = this.getQuota(org?.plan);
    const tier = AiPricingEngine.getModelTier(modelId);

    if (!quota.allowedModelTiers.includes(tier)) {
      return {
        allowed: false,
        reason: `Les modèles de niveau PREMIUM (${modelId}) nécessitent le plan Leader/Pro ou Agence. Votre plan actuel (${quota.planName}) donne accès aux modèles LLM Rapide.`,
      };
    }

    return { allowed: true };
  }

  /**
   * Vérifie si l'organisation peut créer un nouveau dossier de connaissances
   */
  public static async assertCanCreateFolder(
    organizationId: string,
  ): Promise<{ allowed: boolean; reason?: string }> {
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { plan: true },
    });
    const quota = this.getQuota(org?.plan);

    const currentCount = await prisma.knowledgeFolder.count({
      where: { organizationId },
    });

    if (currentCount >= quota.maxKnowledgeFolders) {
      return {
        allowed: false,
        reason: `Limite de ${quota.maxKnowledgeFolders} dossier(s) atteinte pour le plan ${quota.planName}.`,
      };
    }

    return { allowed: true };
  }

  /**
   * Vérifie si la taille du fichier importé respecte le plafond du plan
   */
  public static async assertFileSize(
    organizationId: string,
    fileSizeBytes: number,
  ): Promise<{ allowed: boolean; reason?: string }> {
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { plan: true },
    });
    const quota = this.getQuota(org?.plan);

    if (fileSizeBytes > quota.maxFileSizeBytes) {
      const maxMb = Math.round(quota.maxFileSizeBytes / (1024 * 1024));
      return {
        allowed: false,
        reason: `Fichier trop volumineux. La limite pour votre plan ${quota.planName} est de ${maxMb} Mo.`,
      };
    }

    return { allowed: true };
  }
}
