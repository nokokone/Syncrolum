import { describe, it, expect, beforeEach, vi } from 'vitest';
import { executeAiWithBilling, executeAiImageWithBilling, estimateTokens } from './ai-billing';
import { checkAndDebitWallet, creditWallet, WalletFundsExhaustedError } from './wallet';

vi.mock('./wallet', async () => {
  const actual = await vi.importActual<typeof import('./wallet')>('./wallet');
  return {
    ...actual,
    checkAndDebitWallet: vi.fn(),
    creditWallet: vi.fn(),
  };
});

describe('AI SaaS Rebilling Engine', () => {
  const organizationId = 'org_alpha_ai';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('estimateTokens', () => {
    it('estimates ~1 token per 4 characters', () => {
      expect(estimateTokens('')).toBe(0);
      expect(estimateTokens('Hello World')).toBe(3);
      expect(estimateTokens('a'.repeat(400))).toBe(100);
    });
  });

  describe('executeAiWithBilling', () => {
    it('pre-reserves estimated tokens, executes LLM call, and refunds difference when actual tokens are lower', async () => {
      // Prompt ~100 chars = 25 tokens. maxTokens = 500. Total estimated ~ 525 tokens => 1 unit.
      // Unit = 1k tokens => Billed = 15 XOF.
      vi.mocked(checkAndDebitWallet).mockResolvedValueOnce({
        success: true,
        balanceRemainingCents: 5000,
        ledgerEntryId: 'ledger_res_1',
      });

      vi.mocked(creditWallet).mockResolvedValueOnce({
        success: true,
        newBalanceCents: 5000,
        ledgerEntryId: 'ledger_ref_1',
      });

      const mockProvider = vi.fn().mockResolvedValue({
        response: { text: 'Voici un script de closing...' },
        usage: { promptTokens: 30, completionTokens: 120, totalTokens: 150 },
      });

      const res = await executeAiWithBilling(
        {
          organizationId,
          prompt: 'Rédige un message pour relancer un prospect',
          maxTokens: 500,
          description: 'Génération Script Closing',
        },
        mockProvider,
      );

      expect(checkAndDebitWallet).toHaveBeenCalledTimes(1);
      expect(mockProvider).toHaveBeenCalledTimes(1);
      expect(res.result).toEqual({ text: 'Voici un script de closing...' });
      expect(res.totalTokens).toBe(150);
      expect(res.billedCents).toBe(15);
      expect(res.syncrolumProfitCents).toBe(10); // 15 billed - 5 provider cost = 10 profit
    });

    it('rejects execution and throws WalletFundsExhaustedError if wallet balance is insufficient', async () => {
      vi.mocked(checkAndDebitWallet).mockResolvedValueOnce({
        success: false,
        error: 'PAUSED_FUNDS_EXHAUSTED',
      });

      const mockProvider = vi.fn();

      await expect(
        executeAiWithBilling(
          {
            organizationId,
            prompt: 'Test prompt',
          },
          mockProvider,
        ),
      ).rejects.toThrow(WalletFundsExhaustedError);

      expect(mockProvider).not.toHaveBeenCalled();
    });

    it('refunds reserved balance completely if LLM provider throws an error', async () => {
      vi.mocked(checkAndDebitWallet).mockResolvedValueOnce({
        success: true,
        balanceRemainingCents: 2000,
        ledgerEntryId: 'ledger_res_fail',
      });

      vi.mocked(creditWallet).mockResolvedValueOnce({
        success: true,
        newBalanceCents: 2015,
        ledgerEntryId: 'ledger_refund_all',
      });

      const mockProvider = vi
        .fn()
        .mockRejectedValue(new Error('OpenRouter 503 Provider Overloaded'));

      await expect(
        executeAiWithBilling(
          {
            organizationId,
            prompt: 'Explain MLM compensation plan',
          },
          mockProvider,
        ),
      ).rejects.toThrow('OpenRouter 503 Provider Overloaded');

      expect(creditWallet).toHaveBeenCalledWith(
        expect.objectContaining({
          organizationId,
          serviceCategory: 'AI_TEXT',
          description: expect.stringContaining('Remboursement intégral'),
        }),
      );
    });
  });

  describe('executeAiImageWithBilling', () => {
    it('debits 500 XOF for 1 image and returns 250 XOF net profit upon success', async () => {
      vi.mocked(checkAndDebitWallet).mockResolvedValueOnce({
        success: true,
        balanceRemainingCents: 8000,
        ledgerEntryId: 'ledger_img_1',
      });

      const mockImageGen = vi.fn().mockResolvedValue('https://cdn.syncrolum.app/gen_1.png');

      const res = await executeAiImageWithBilling(
        {
          organizationId,
          imageCount: 1,
          prompt: 'Bannière de présentation business Dynace Global',
        },
        mockImageGen,
      );

      expect(checkAndDebitWallet).toHaveBeenCalledWith(
        expect.objectContaining({
          organizationId,
          serviceCategory: 'AI_IMAGE',
          amountCents: 500, // 250 * 2.0 markup
        }),
      );

      expect(res.result).toBe('https://cdn.syncrolum.app/gen_1.png');
      expect(res.billedCents).toBe(500);
      expect(res.providerCostCents).toBe(250);
      expect(res.syncrolumProfitCents).toBe(250);
    });
  });
});
