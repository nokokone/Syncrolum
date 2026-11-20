import { describe, it, expect, vi, beforeEach } from 'vitest';
import { detectDialPrefix, getOrCreateRoutingPolicy, dispatchSmartMessage } from './smart-router';

// Mocks
const mockPolicyFindUnique = vi.fn();
const mockPolicyCreate = vi.fn();
const mockRateFindMany = vi.fn();
const mockWalletFindUnique = vi.fn();
const mockDispatchLogCreate = vi.fn();
const mockSendSmsForOrg = vi.fn();
const mockCheckAndDebitWallet = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    messagingRoutingPolicy: {
      findUnique: (...args: unknown[]) => mockPolicyFindUnique(...args),
      create: (...args: unknown[]) => mockPolicyCreate(...args),
    },
    messagingRate: {
      findMany: (...args: unknown[]) => mockRateFindMany(...args),
    },
    wallet: {
      findUnique: (...args: unknown[]) => mockWalletFindUnique(...args),
    },
    messageDispatchLog: {
      create: (...args: unknown[]) => mockDispatchLogCreate(...args),
    },
  },
}));

vi.mock('@/lib/syncrolum/billing/wallet', () => ({
  checkAndDebitWallet: (...args: unknown[]) => mockCheckAndDebitWallet(...args),
}));

vi.mock('@/lib/syncrolum/sms/dispatcher', () => ({
  sendSmsForOrg: (...args: unknown[]) => mockSendSmsForOrg(...args),
}));

describe('Smart Messaging Router (Sent.dm-style)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('detectDialPrefix', () => {
    it('detects Côte d’Ivoire (+225) correctly', () => {
      expect(detectDialPrefix('+2250708091011')).toEqual({ dialPrefix: '+225', countryCode: 'CI' });
      expect(detectDialPrefix('002250506070809')).toEqual({
        dialPrefix: '+225',
        countryCode: 'CI',
      });
    });

    it('detects Sénégal (+221) and Cameroun (+237)', () => {
      expect(detectDialPrefix('+221770001122')).toEqual({ dialPrefix: '+221', countryCode: 'SN' });
      expect(detectDialPrefix('+237699112233')).toEqual({ dialPrefix: '+237', countryCode: 'CM' });
    });

    it('detects France (+33)', () => {
      expect(detectDialPrefix('+33612345678')).toEqual({ dialPrefix: '+33', countryCode: 'FR' });
    });
  });

  describe('getOrCreateRoutingPolicy', () => {
    it('returns existing policy if found', async () => {
      mockPolicyFindUnique.mockResolvedValueOnce({
        id: 'pol_1',
        organizationId: 'org_abidjan',
        channelOrder: ['WHATSAPP', 'SMS'],
        fallbackDelayS: 45,
        optimizeFor: 'DELIVERABILITY',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const policy = await getOrCreateRoutingPolicy('org_abidjan');
      expect(policy.channelOrder).toEqual(['WHATSAPP', 'SMS']);
      expect(policy.fallbackDelayS).toBe(45);
      expect(policy.optimizeFor).toBe('DELIVERABILITY');
    });

    it('creates default policy if none exists', async () => {
      mockPolicyFindUnique.mockResolvedValueOnce(null);
      mockPolicyCreate.mockResolvedValueOnce({
        id: 'pol_default',
        organizationId: 'org_new',
        channelOrder: ['WHATSAPP', 'SMS', 'EMAIL'],
        fallbackDelayS: 30,
        optimizeFor: 'COST',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const policy = await getOrCreateRoutingPolicy('org_new');
      expect(policy.channelOrder).toEqual(['WHATSAPP', 'SMS', 'EMAIL']);
      expect(policy.fallbackDelayS).toBe(30);
      expect(policy.optimizeFor).toBe('COST');
    });
  });

  describe('dispatchSmartMessage', () => {
    it('successfully delivers message on WhatsApp when provider delivers', async () => {
      mockPolicyFindUnique.mockResolvedValueOnce({
        id: 'pol_1',
        organizationId: 'org_test',
        channelOrder: ['WHATSAPP', 'SMS'],
        fallbackDelayS: 30,
        optimizeFor: 'COST',
      });

      mockRateFindMany.mockResolvedValueOnce([
        {
          id: 'rate_wa',
          channel: 'WHATSAPP',
          provider: 'WASENDER',
          costXof: 10,
          sellPriceXof: 15,
          isActive: true,
          dialPrefix: '+225',
          countryCode: 'CI',
        },
      ]);

      mockWalletFindUnique.mockResolvedValueOnce({ balanceCents: 5000 });
      mockCheckAndDebitWallet.mockResolvedValueOnce({ ok: true });
      mockDispatchLogCreate.mockResolvedValueOnce({ id: 'log_disp_123' });

      const result = await dispatchSmartMessage({
        organizationId: 'org_test',
        recipientPhone: '+2250708091011',
        body: 'Bienvenue chez Syncrolum !',
      });

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.resolvedChannel).toBe('WHATSAPP');
        expect(result.providerUsed).toBe('WASENDER');
        expect(result.fallbackCount).toBe(0);
        expect(result.billedXof).toBe(15);
        expect(mockCheckAndDebitWallet).toHaveBeenCalledWith(
          expect.objectContaining({
            organizationId: 'org_test',
            amountCents: 15,
          }),
        );
      }
    });

    it('cascades to SMS when WhatsApp fails (fallback waterfall)', async () => {
      mockPolicyFindUnique.mockResolvedValueOnce({
        id: 'pol_1',
        organizationId: 'org_test',
        channelOrder: ['WHATSAPP', 'SMS'],
        fallbackDelayS: 30,
        optimizeFor: 'COST',
      });

      // Rates for WhatsApp (empty / unroutable)
      mockRateFindMany.mockResolvedValueOnce([]);

      // Rates for SMS
      mockRateFindMany.mockResolvedValueOnce([
        {
          id: 'rate_sms',
          channel: 'SMS',
          provider: 'ORANGE',
          costXof: 15,
          sellPriceXof: 20,
          isActive: true,
          dialPrefix: '+225',
          countryCode: 'CI',
        },
      ]);

      mockWalletFindUnique.mockResolvedValueOnce({ balanceCents: 5000 });
      mockSendSmsForOrg.mockResolvedValueOnce({ ok: true, logId: 'sms_log_1' });
      mockCheckAndDebitWallet.mockResolvedValueOnce({ ok: true });
      mockDispatchLogCreate.mockResolvedValueOnce({ id: 'log_disp_fallback' });

      const result = await dispatchSmartMessage({
        organizationId: 'org_test',
        recipientPhone: '+2250708091011',
        body: 'Votre code de confirmation : 4829',
      });

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.resolvedChannel).toBe('SMS');
        expect(result.providerUsed).toBe('ORANGE');
        expect(result.fallbackCount).toBe(1);
        expect(result.billedXof).toBe(20);
        expect(result.attempts).toHaveLength(2); // 1 skipped WA + 1 delivered SMS
      }
    });

    it('rejects with INVALID_PHONE if number is unparseable', async () => {
      mockDispatchLogCreate.mockResolvedValueOnce({ id: 'log_err' });

      const result = await dispatchSmartMessage({
        organizationId: 'org_test',
        recipientPhone: 'abc-invalid',
        body: 'Hello',
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.reason).toBe('INVALID_PHONE');
      }
    });
  });
});
