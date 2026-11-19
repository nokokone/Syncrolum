import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RebillingEngine } from './rebilling-engine';
import { getRedis } from '@/lib/server/redis';
import { prisma } from '@/lib/server/prisma';
import { checkAndDebitWallet } from './wallet';
import type { Redis } from '@upstash/redis';
import type { Wallet } from '@prisma/client';

vi.mock('@/lib/server/redis', () => ({
  getRedis: vi.fn(),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    wallet: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
  },
}));

vi.mock('./wallet', () => ({
  checkAndDebitWallet: vi.fn(),
  getOrCreateWallet: vi.fn(),
}));

describe('RebillingEngine (Fast-Path Upstash Redis & Neon)', () => {
  const orgId = 'org_fast_path_test';

  const mockRedis = {
    get: vi.fn(),
    set: vi.fn().mockResolvedValue('OK'),
    del: vi.fn().mockResolvedValue(1),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('checkFunds (Fast-Path)', () => {
    it('returns true instantly from Redis cache without querying PostgreSQL', async () => {
      vi.mocked(getRedis).mockReturnValue(mockRedis as unknown as Redis);
      mockRedis.get.mockResolvedValueOnce('5000'); // 5000 centimes cached

      const hasFunds = await RebillingEngine.checkFunds(orgId, 50);

      expect(hasFunds).toBe(true);
      expect(mockRedis.get).toHaveBeenCalledWith(`wallet:balance:${orgId}`);
      expect(prisma.wallet.findUnique).not.toHaveBeenCalled();
    });

    it('returns false instantly from Redis cache when balance is below minimum', async () => {
      vi.mocked(getRedis).mockReturnValue(mockRedis as unknown as Redis);
      mockRedis.get.mockResolvedValueOnce('30'); // 30 centimes cached < 50 required

      const hasFunds = await RebillingEngine.checkFunds(orgId, 50);

      expect(hasFunds).toBe(false);
      expect(prisma.wallet.findUnique).not.toHaveBeenCalled();
    });

    it('falls back to Neon PostgreSQL on cache miss and warms Redis cache', async () => {
      vi.mocked(getRedis).mockReturnValue(mockRedis as unknown as Redis);
      mockRedis.get.mockResolvedValueOnce(null); // Cache miss

      vi.mocked(prisma.wallet.findFirst).mockResolvedValueOnce({
        balanceCents: 10000,
      } as unknown as Wallet);

      const hasFunds = await RebillingEngine.checkFunds(orgId, 500);

      expect(hasFunds).toBe(true);
      expect(prisma.wallet.findFirst).toHaveBeenCalledWith({
        where: { organizationId: orgId },
        select: { balanceCents: true },
      });
      expect(mockRedis.set).toHaveBeenCalledWith(`wallet:balance:${orgId}`, '10000', { ex: 60 });
    });

    it('falls back gracefully to database if Redis throws', async () => {
      vi.mocked(getRedis).mockReturnValue(mockRedis as unknown as Redis);
      mockRedis.get.mockRejectedValueOnce(new Error('Redis connection timeout'));

      vi.mocked(prisma.wallet.findFirst).mockResolvedValueOnce({
        balanceCents: 200,
      } as unknown as Wallet);

      const hasFunds = await RebillingEngine.checkFunds(orgId, 100);

      expect(hasFunds).toBe(true);
      expect(prisma.wallet.findFirst).toHaveBeenCalled();
    });
  });

  describe('chargeUsage', () => {
    it('charges usage with x4 markup and synchronizes new balance in Redis', async () => {
      vi.mocked(getRedis).mockReturnValue(mockRedis as unknown as Redis);

      vi.mocked(checkAndDebitWallet).mockResolvedValueOnce({
        success: true,
        balanceRemainingCents: 4920,
        ledgerEntryId: 'led_ai_123',
      });

      const res = await RebillingEngine.chargeUsage({
        organizationId: orgId,
        category: 'AI_TEXT',
        providerCostCents: 20, // 20 XOF provider base
        description: 'Génération Email IA (4 000 tokens)',
        markupMultiplier: 4.0,
      });

      expect(res.billedCents).toBe(80); // 20 * 4 = 80 XOF
      expect(res.profitCents).toBe(60); // 80 - 20 = 60 XOF net profit
      expect(res.remainingBalanceCents).toBe(4920);

      expect(checkAndDebitWallet).toHaveBeenCalledWith(
        expect.objectContaining({
          organizationId: orgId,
          serviceCategory: 'AI_TEXT',
          amountCents: 80,
          description: 'Génération Email IA (4 000 tokens)',
        }),
      );

      expect(mockRedis.set).toHaveBeenCalledWith(`wallet:balance:${orgId}`, '4920', { ex: 60 });
    });

    it('throws error and invalidates Redis cache if debit fails due to insufficient funds', async () => {
      vi.mocked(getRedis).mockReturnValue(mockRedis as unknown as Redis);

      vi.mocked(checkAndDebitWallet).mockResolvedValueOnce({
        success: false,
        error: 'PAUSED_FUNDS_EXHAUSTED',
      });

      await expect(
        RebillingEngine.chargeUsage({
          organizationId: orgId,
          category: 'AI_TEXT',
          providerCostCents: 100,
          description: 'Génération Email IA',
        }),
      ).rejects.toThrow('Solde insuffisant pour finaliser la facturation AI_TEXT.');

      expect(mockRedis.del).toHaveBeenCalledWith(`wallet:balance:${orgId}`);
    });
  });
});
