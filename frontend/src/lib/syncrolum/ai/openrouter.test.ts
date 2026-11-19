import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  calculateTokenCost,
  callOpenRouterAPI,
  generateEmailCopy,
} from './openrouter';
import { RebillingEngine } from '@/lib/syncrolum/billing/rebilling-engine';

vi.mock('@/lib/syncrolum/billing/rebilling-engine', () => ({
  RebillingEngine: {
    checkFunds: vi.fn(),
    chargeUsage: vi.fn(),
  },
}));

describe('OpenRouter AI Integration & Rebilling (Sprint 5)', () => {
  const orgId = 'org_leader_dynace';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('calculateTokenCost', () => {
    it('calculates wholesale base cost accurately across LLM models', () => {
      // 1000 tokens claude-3-haiku @ 5 XOF/1k = 5 XOF
      expect(calculateTokenCost(1000, 'anthropic/claude-3-haiku')).toBe(5);

      // 3500 tokens claude-3-haiku => ceil(3.5) = 4 units => 20 XOF
      expect(calculateTokenCost(3500, 'anthropic/claude-3-haiku')).toBe(20);

      // 2000 tokens deepseek-chat @ 2 XOF/1k = 4 XOF
      expect(calculateTokenCost(2000, 'deepseek/deepseek-chat')).toBe(4);

      // 1000 tokens claude-3.5-sonnet @ 25 XOF/1k = 25 XOF
      expect(calculateTokenCost(1000, 'anthropic/claude-3.5-sonnet')).toBe(25);

      // 0 tokens = 0 XOF
      expect(calculateTokenCost(0)).toBe(0);
    });
  });

  describe('callOpenRouterAPI', () => {
    it('generates simulated copy when API key is mock or absent', async () => {
      const res = await callOpenRouterAPI('Rédige une accroche pour le pack business');
      expect(res.text).toContain('Dynace Global');
      expect(res.usage.total_tokens).toBeGreaterThan(0);
      expect(res.model).toBe('anthropic/claude-3-haiku');
    });
  });

  describe('generateEmailCopy', () => {
    it('executes full sequence: Redis fast-path check, AI call, and x4 rebilling charge', async () => {
      vi.mocked(RebillingEngine.checkFunds).mockResolvedValueOnce(true);

      vi.mocked(RebillingEngine.chargeUsage).mockResolvedValueOnce({
        success: true,
        billedCents: 20, // 5 base * 4 markup = 20 XOF
        profitCents: 15, // 20 - 5 = 15 XOF profit
        remainingBalanceCents: 4980,
      });

      const emailCopy = await generateEmailCopy(
        orgId,
        'Rédige une séquence email de bienvenue pour un nouveau distributeur',
        {
          model: 'anthropic/claude-3-haiku',
          markupMultiplier: 4.0,
        },
      );

      // 1. Fast-path check
      expect(RebillingEngine.checkFunds).toHaveBeenCalledWith(orgId, 50);

      // 2. Charging usage with x4 markup
      expect(RebillingEngine.chargeUsage).toHaveBeenCalledWith(
        expect.objectContaining({
          organizationId: orgId,
          category: 'AI_TEXT',
          markupMultiplier: 4.0,
          metadata: expect.objectContaining({
            provider: 'openrouter',
            model: 'anthropic/claude-3-haiku',
          }),
        }),
      );

      // 3. Return content
      expect(typeof emailCopy).toBe('string');
      expect(emailCopy.length).toBeGreaterThan(10);
    });

    it('rejects execution immediately without calling OpenRouter if wallet has insufficient funds', async () => {
      vi.mocked(RebillingEngine.checkFunds).mockResolvedValueOnce(false); // Refused by Redis fast path

      await expect(
        generateEmailCopy(orgId, 'Rédige une relance'),
      ).rejects.toThrow('Veuillez recharger votre portefeuille');

      expect(RebillingEngine.chargeUsage).not.toHaveBeenCalled();
    });
  });
});
