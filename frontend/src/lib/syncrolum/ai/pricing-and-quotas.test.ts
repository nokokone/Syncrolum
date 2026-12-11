import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AiPricingEngine, QuotaGuard, USD_TO_XOF, AI_REBILLING_RULES } from './pricing-and-quotas';

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    organization: {
      findUnique: vi.fn(),
    },
    aiAgent: {
      count: vi.fn(),
    },
    knowledgeFolder: {
      count: vi.fn(),
    },
  },
}));

import { prisma } from '@/lib/server/prisma';

describe('AI Operating Engine — Pricing & Quota Guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('1. Grille de Refacturation (Rebilling Wallet)', () => {
    it('applique le taux de conversion 1 USD = 600 XOF', () => {
      expect(USD_TO_XOF).toBe(600);
    });

    it('identifie correctement les tiers FAST vs PREMIUM', () => {
      expect(AiPricingEngine.getModelTier('deepseek/deepseek-chat')).toBe('FAST');
      expect(AiPricingEngine.getModelTier('gemini-1.5-flash')).toBe('FAST');
      expect(AiPricingEngine.getModelTier('google/gemini-2.0-flash-001')).toBe('FAST');

      expect(AiPricingEngine.getModelTier('anthropic/claude-3-5-sonnet')).toBe('PREMIUM');
      expect(AiPricingEngine.getModelTier('mistral/mistral-large')).toBe('PREMIUM');
      expect(AiPricingEngine.getModelTier('gemini-1.5-pro')).toBe('PREMIUM');
    });

    it('calcule la facturation LLM Rapide via calculateLlmChargeXof', () => {
      // 500 tokens : providerCostXof = ceil(0.05) = 1, rawBilled = 1 * 4 = 4 XOF
      const r1 = AiPricingEngine.calculateLlmCost('deepseek/deepseek-chat', 500);
      expect(r1.billedXof).toBe(4);
      expect(r1.providerCostEstimatedXof).toBe(1);
      expect(r1.tier).toBe('FAST');

      // 2 500 tokens : providerCostXof = ceil(0.25) = 1, rawBilled = 1 * 4 = 4 XOF
      const r2 = AiPricingEngine.calculateLlmCost('deepseek/deepseek-chat', 2500);
      expect(r2.billedXof).toBe(4);

      // 10 000 tokens : providerCostXof = ceil(1.0) = 1, rawBilled = 1 * 4 = 4 XOF
      const r3 = AiPricingEngine.calculateLlmCost('deepseek/deepseek-chat', 10000);
      expect(r3.billedXof).toBe(4);

      // 15 000 tokens : providerCostXof = ceil(1.5) = 2, rawBilled = 2 * 4 = 8 XOF
      const r4 = AiPricingEngine.calculateLlmCost('gemini-1.5-flash', 15000);
      expect(r4.billedXof).toBe(8);
      expect(r4.providerCostEstimatedXof).toBe(2);
    });

    it('calcule la facturation LLM Premium (7 XOF / 1 000 tokens, min 10 XOF)', () => {
      // 500 tokens : sous le seuil -> plancher 10 XOF
      const r1 = AiPricingEngine.calculateLlmCost('anthropic/claude-3-5-sonnet', 500);
      expect(r1.billedXof).toBe(10);
      expect(r1.tier).toBe('PREMIUM');

      // 2 000 tokens : (2000 / 1000) * 7 = 14 XOF
      const r2 = AiPricingEngine.calculateLlmCost('claude-3-5-sonnet', 2000);
      expect(r2.billedXof).toBe(14);

      // 2 500 tokens : ceil(2.5 * 7) = 18 XOF
      const r3 = AiPricingEngine.calculateLlmCost('gemini-1.5-pro', 2500);
      expect(r3.billedXof).toBe(18);
    });

    it('calcule la facturation Embeddings RAG (1 XOF / 15 000 tokens)', () => {
      expect(AiPricingEngine.calculateEmbeddingCost(5000)).toBe(1);
      expect(AiPricingEngine.calculateEmbeddingCost(15000)).toBe(1);
      expect(AiPricingEngine.calculateEmbeddingCost(30000)).toBe(2);
    });

    it('calcule la facturation OCR Vision (5 XOF / page scannée)', () => {
      expect(AiPricingEngine.calculateOcrCost(1)).toBe(5);
      expect(AiPricingEngine.calculateOcrCost(4)).toBe(20);
    });

    it('calcule les forfaits Web et YouTube', () => {
      expect(AiPricingEngine.getWebScrapingCost(1)).toBe(5);
      expect(AiPricingEngine.getWebScrapingCost(3)).toBe(15);

      expect(AiPricingEngine.getYoutubeCost(1)).toBe(10);
      expect(AiPricingEngine.getYoutubeCost(2)).toBe(20);
    });

    it('calcule la transcription audio/vidéo (15 XOF / minute)', () => {
      expect(AiPricingEngine.getAudioTranscriptionCost(1)).toBe(15);
      expect(AiPricingEngine.getAudioTranscriptionCost(5)).toBe(75);
    });
  });

  describe('2. Quotas & Plafonds par Plan', () => {
    it('renvoie les quotas corrects selon le plan souscrit', () => {
      const starter = QuotaGuard.getQuota('STARTER');
      expect(starter.maxActiveAgents).toBe(1);
      expect(starter.allowedModelTiers).toEqual(['FAST']);
      expect(starter.maxKnowledgeFolders).toBe(2);
      expect(starter.monthlyFreeCreditXof).toBe(1000);

      const pro = QuotaGuard.getQuota('PRO');
      expect(pro.maxActiveAgents).toBe(4);
      expect(pro.allowedModelTiers).toContain('PREMIUM');
      expect(pro.maxKnowledgeFolders).toBe(10);
      expect(pro.monthlyFreeCreditXof).toBe(5000);

      const infinity = QuotaGuard.getQuota('INFINITY');
      expect(infinity.maxActiveAgents).toBe(20);
      expect(infinity.maxStorageBytes).toBe(5 * 1024 * 1024 * 1024);
      expect(infinity.monthlyFreeCreditXof).toBe(15000);
    });

    it('bloque l’activation d’un 2e agent sur le plan STARTER', async () => {
      vi.mocked(prisma.organization.findUnique).mockResolvedValueOnce({ plan: 'STARTER' } as never);
      vi.mocked(prisma.aiAgent.count).mockResolvedValueOnce(1); // Déjà 1 actif

      const check = await QuotaGuard.assertCanCreateOrActivateAgent('org_starter');
      expect(check.allowed).toBe(false);
      expect(check.reason).toContain('Limite de 1 agent(s) actif(s) atteinte');
    });

    it('bloque l’utilisation d’un modèle PREMIUM sur le plan STARTER', async () => {
      vi.mocked(prisma.organization.findUnique).mockResolvedValueOnce({ plan: 'STARTER' } as never);

      const check = await QuotaGuard.assertCanUseModel('org_starter', 'claude-3-5-sonnet');
      expect(check.allowed).toBe(false);
      expect(check.reason).toContain('nécessitent le plan Leader/Pro ou Agence');
    });

    it('autorise un modèle PREMIUM sur le plan PRO ou INFINITY', async () => {
      vi.mocked(prisma.organization.findUnique).mockResolvedValueOnce({ plan: 'PRO' } as never);

      const check = await QuotaGuard.assertCanUseModel('org_pro', 'claude-3-5-sonnet');
      expect(check.allowed).toBe(true);
    });

    it('vérifie la limite de taille de fichier selon le plan', async () => {
      vi.mocked(prisma.organization.findUnique).mockResolvedValueOnce({ plan: 'STARTER' } as never);

      // 6 Mo sur Starter (max 5 Mo) -> Rejet
      const checkOver = await QuotaGuard.assertFileSize('org_starter', 6 * 1024 * 1024);
      expect(checkOver.allowed).toBe(false);

      vi.mocked(prisma.organization.findUnique).mockResolvedValueOnce({
        plan: 'INFINITY',
      } as never);
      // 20 Mo sur Infinity (max 25 Mo) -> Accepté
      const checkValid = await QuotaGuard.assertFileSize('org_inf', 20 * 1024 * 1024);
      expect(checkValid.allowed).toBe(true);
    });
  });
});
