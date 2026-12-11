import { describe, it, expect, beforeEach, vi } from 'vitest';
import { fetchWalletOverview, updateWalletAutoRecharge, topUpWallet } from './wallet';
import {
  getWalletStatement,
  getOrCreateWallet,
  creditWallet,
} from '@/lib/syncrolum/billing/wallet';

const mockRevalidatePath = vi.fn();
const mockWalletUpdate = vi.fn();

// Isolation multi-tenant : l'action authentifie l'appelant et vérifie son accès
// à l'organisation. Ici on simule un membre autorisé de l'organisation demandée.
vi.mock('@/lib/server/tenant/action-org', () => ({
  requireActionOrg: vi.fn(async (orgId?: string | null) => ({
    userId: 'user_test',
    organizationId: orgId || 'org_resolved',
  })),
}));

vi.mock('next/cache', () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    wallet: {
      update: (...args: unknown[]) => mockWalletUpdate(...args),
    },
  },
}));

vi.mock('@/lib/syncrolum/billing/wallet', async () => {
  const actual = await vi.importActual<typeof import('@/lib/syncrolum/billing/wallet')>(
    '@/lib/syncrolum/billing/wallet',
  );
  return {
    ...actual,
    getWalletStatement: vi.fn(),
    getOrCreateWallet: vi.fn(),
    creditWallet: vi.fn(),
  };
});

describe('Wallet Server Actions', () => {
  const orgId = 'org_leader_yeo';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('fetchWalletOverview', () => {
    it('returns formatted wallet details, ledger history, and pricing matrix', async () => {
      vi.mocked(getWalletStatement).mockResolvedValueOnce({
        wallet: {
          id: 'w_1',
          organizationId: orgId,
          balanceCents: 15000,
          currency: 'XOF',
          autoRechargeEnabled: true,
          thresholdCents: 2000,
          rechargeAmountCents: 10000,
          stripePaymentMethodId: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        transactions: [
          {
            id: 'led_1',
            walletId: 'w_1',
            type: 'CREDIT',
            status: 'COMPLETED',
            reference: null,
            serviceCategory: 'SMS',
            amountCents: 10000,
            description: 'Recharge Wave Mobile Money',
            metadata: null,
            createdAt: new Date('2026-11-16T12:00:00Z'),
          },
          {
            id: 'led_2',
            walletId: 'w_1',
            type: 'DEBIT',
            status: 'COMPLETED',
            reference: null,
            serviceCategory: 'SMS',
            amountCents: 60,
            description: 'Envoi SMS post-achat',
            metadata: null,
            createdAt: new Date('2026-11-16T13:00:00Z'),
          },
        ],
      });

      const res = await fetchWalletOverview(orgId);

      expect(res.success).toBe(true);
      expect(res.data?.wallet.balanceCents).toBe(15000);
      expect(res.data?.wallet.formattedBalance).toContain('XOF');
      expect(res.data?.transactions).toHaveLength(2);
      expect(res.data!.transactions[0]!.formattedAmount).toContain('+');
      expect(res.data!.transactions[1]!.formattedAmount).toContain('-');
      expect(res.data?.pricing.SMS.providerBaseCents).toBe(20);
      expect(res.data?.pricing.SMS.defaultMarkup).toBe(3.0);
    });

    it('returns error if organizationId is missing', async () => {
      const res = await fetchWalletOverview('');
      expect(res.success).toBe(false);
      expect(res.error).toBe("Identifiant d'organisation requis.");
    });
  });

  describe('updateWalletAutoRecharge', () => {
    it('validates minimum threshold and recharge amounts', async () => {
      const resThreshold = await updateWalletAutoRecharge(orgId, {
        autoRechargeEnabled: true,
        thresholdCents: 50, // < 100
        rechargeAmountCents: 5000,
      });
      expect(resThreshold.success).toBe(false);
      expect(resThreshold.error).toContain('au moins 100 centimes');

      const resAmount = await updateWalletAutoRecharge(orgId, {
        autoRechargeEnabled: true,
        thresholdCents: 1000,
        rechargeAmountCents: 200, // < 500
      });
      expect(resAmount.success).toBe(false);
      expect(resAmount.error).toContain('au moins 500 centimes');
    });

    it('updates wallet settings and revalidates paths', async () => {
      vi.mocked(getOrCreateWallet).mockResolvedValueOnce({
        id: 'w_1',
        organizationId: orgId,
        balanceCents: 5000,
        currency: 'XOF',
        autoRechargeEnabled: false,
        thresholdCents: 2000,
        rechargeAmountCents: 10000,
        stripePaymentMethodId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      mockWalletUpdate.mockResolvedValueOnce({});

      const res = await updateWalletAutoRecharge(orgId, {
        autoRechargeEnabled: true,
        thresholdCents: 3000,
        rechargeAmountCents: 20000,
      });

      expect(res.success).toBe(true);
      expect(mockWalletUpdate).toHaveBeenCalledWith({
        where: { id: 'w_1' },
        data: {
          autoRechargeEnabled: true,
          thresholdCents: 3000,
          rechargeAmountCents: 20000,
        },
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith('/app/settings');
    });
  });

  describe('topUpWallet', () => {
    it('rejects recharge amounts below 500 centimes', async () => {
      const res = await topUpWallet({
        organizationId: orgId,
        amountCents: 100,
        paymentMethod: 'WAVE',
      });
      expect(res.success).toBe(false);
      expect(res.error).toContain('minimum de recharge');
    });

    it('credits wallet, writes ledger, and revalidates path on successful top-up', async () => {
      vi.mocked(creditWallet).mockResolvedValueOnce({
        success: true,
        newBalanceCents: 25000,
        ledgerEntryId: 'led_topup_1',
      });

      const res = await topUpWallet({
        organizationId: orgId,
        amountCents: 25000,
        paymentMethod: 'WAVE',
        phoneNumber: '+2250701020304',
      });

      expect(res.success).toBe(true);
      expect(res.newBalanceCents).toBe(25000);
      expect(creditWallet).toHaveBeenCalledWith(
        expect.objectContaining({
          organizationId: orgId,
          amountCents: 25000,
          description: expect.stringContaining('WAVE'),
        }),
      );
      expect(mockRevalidatePath).toHaveBeenCalledWith('/app/settings');
    });
  });
});
