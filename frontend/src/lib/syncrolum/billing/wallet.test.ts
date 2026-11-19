import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  calculateServiceCost,
  getOrCreateWallet,
  checkAndDebitWallet,
  creditWallet,
  getWalletStatement,
  WalletFundsExhaustedError,
} from './wallet';
import { executeWithBilling } from './interceptor';

const mockWalletFindUnique = vi.fn();
const mockWalletCreate = vi.fn();
const mockWalletUpdateMany = vi.fn();
const mockWalletUpdate = vi.fn();
const mockWalletFindUniqueOrThrow = vi.fn();
const mockLedgerEntryCreate = vi.fn();
const mockLedgerEntryFindMany = vi.fn();
const mockTransaction = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    wallet: {
      findUnique: (...args: unknown[]) => mockWalletFindUnique(...args),
      findUniqueOrThrow: (...args: unknown[]) => mockWalletFindUniqueOrThrow(...args),
      create: (...args: unknown[]) => mockWalletCreate(...args),
      updateMany: (...args: unknown[]) => mockWalletUpdateMany(...args),
      update: (...args: unknown[]) => mockWalletUpdate(...args),
    },
    ledgerEntry: {
      create: (...args: unknown[]) => mockLedgerEntryCreate(...args),
      findMany: (...args: unknown[]) => mockLedgerEntryFindMany(...args),
    },
    $transaction: (fn: (tx: unknown) => unknown) => mockTransaction(fn),
  },
}));

describe('SaaS Rebilling & Virtual Wallet Engine (Sprint 5)', () => {
  const orgId = 'org_leader_test';
  const walletId = 'wallet_leader_123';

  beforeEach(() => {
    vi.clearAllMocks();

    mockTransaction.mockImplementation(async (callback: unknown) => {
      if (typeof callback === 'function') {
        return callback({
          wallet: {
            updateMany: mockWalletUpdateMany,
            update: mockWalletUpdate,
            findUnique: mockWalletFindUnique,
            findUniqueOrThrow: mockWalletFindUniqueOrThrow,
          },
          ledgerEntry: {
            create: mockLedgerEntryCreate,
          },
        });
      }
      return callback;
    });
  });

  describe('calculateServiceCost', () => {
    it('calculates SMS cost with default 3.0x markup', () => {
      // 1 segment SMS: 20 XOF provider base * 3.0 = 60 XOF
      const cost1 = calculateServiceCost('SMS', 1);
      expect(cost1.providerCostCents).toBe(20);
      expect(cost1.billedCents).toBe(60);
      expect(cost1.markupMultiplier).toBe(3.0);
      expect(cost1.units).toBe(1);

      // 3 segments SMS: 60 XOF provider base * 3.0 = 180 XOF
      const cost3 = calculateServiceCost('SMS', 3);
      expect(cost3.providerCostCents).toBe(60);
      expect(cost3.billedCents).toBe(180);
    });

    it('calculates AI token cost with 3.0x markup', () => {
      // 2 units (2,000 tokens) @ 5 XOF base = 10 XOF provider base * 3.0 = 30 XOF
      const costAi = calculateServiceCost('AI_TEXT', 2);
      expect(costAi.providerCostCents).toBe(10);
      expect(costAi.billedCents).toBe(30);
    });

    it('allows custom markup multiplier override', () => {
      const customCost = calculateServiceCost('SMS', 1, { markupMultiplier: 4.5 });
      expect(customCost.providerCostCents).toBe(20);
      expect(customCost.billedCents).toBe(90); // 20 * 4.5 = 90
    });
  });

  describe('getOrCreateWallet', () => {
    it('returns existing wallet if already initialized', async () => {
      mockWalletFindUnique.mockResolvedValueOnce({
        id: walletId,
        organizationId: orgId,
        balanceCents: 5000,
        currency: 'XOF',
      });

      const wallet = await getOrCreateWallet(orgId);

      expect(mockWalletFindUnique).toHaveBeenCalledWith({
        where: {
          organizationId_currency: {
            organizationId: orgId,
            currency: 'XOF',
          },
        },
      });
      expect(mockWalletCreate).not.toHaveBeenCalled();
      expect(wallet.id).toBe(walletId);
      expect(wallet.balanceCents).toBe(5000);
    });

    it('creates a new wallet with zero balance if none exists', async () => {
      mockWalletFindUnique.mockResolvedValueOnce(null);
      mockWalletCreate.mockResolvedValueOnce({
        id: walletId,
        organizationId: orgId,
        balanceCents: 0,
        currency: 'XOF',
        autoRechargeEnabled: false,
        thresholdCents: 2000,
        rechargeAmountCents: 10000,
      });

      const wallet = await getOrCreateWallet(orgId);

      expect(mockWalletCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          organizationId: orgId,
          currency: 'XOF',
          balanceCents: 0,
          thresholdCents: 2000,
          rechargeAmountCents: 10000,
        }),
      });
      expect(wallet.id).toBe(walletId);
    });
  });

  describe('checkAndDebitWallet', () => {
    it('debits balance atomically and creates a DEBIT LedgerEntry when balance is sufficient', async () => {
      mockWalletFindUnique.mockResolvedValue({
        id: walletId,
        organizationId: orgId,
        balanceCents: 10000,
        autoRechargeEnabled: false,
        thresholdCents: 2000,
        rechargeAmountCents: 10000,
      });

      mockWalletUpdateMany.mockResolvedValueOnce({ count: 1 }); // Atomic decrement succeeded
      mockLedgerEntryCreate.mockResolvedValueOnce({ id: 'ledger_entry_1' });
      mockWalletFindUniqueOrThrow.mockResolvedValueOnce({
        id: walletId,
        balanceCents: 9940,
        autoRechargeEnabled: false,
      });

      const result = await checkAndDebitWallet({
        organizationId: orgId,
        serviceCategory: 'SMS',
        amountCents: 60,
        description: 'SMS notification prospect (+2250700000000)',
      });

      expect(result.success).toBe(true);
      expect(result.balanceRemainingCents).toBe(9940);
      expect(result.ledgerEntryId).toBe('ledger_entry_1');
      expect(mockWalletUpdateMany).toHaveBeenCalledWith({
        where: {
          id: walletId,
          balanceCents: { gte: 60 },
        },
        data: {
          balanceCents: { decrement: 60 },
        },
      });
      expect(mockLedgerEntryCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          walletId,
          type: 'DEBIT',
          serviceCategory: 'SMS',
          amountCents: 60,
        }),
      });
    });

    it('blocks debit and returns error when balance is insufficient (no overdraft)', async () => {
      mockWalletFindUnique.mockResolvedValue({
        id: walletId,
        organizationId: orgId,
        balanceCents: 50,
        autoRechargeEnabled: false,
      });

      mockWalletUpdateMany.mockResolvedValueOnce({ count: 0 }); // Update condition balanceCents >= 60 was not met!

      const result = await checkAndDebitWallet({
        organizationId: orgId,
        serviceCategory: 'SMS',
        amountCents: 60,
        description: 'SMS notification prospect',
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('Solde insuffisant');
      expect(mockLedgerEntryCreate).not.toHaveBeenCalled();
    });

    it('flags autoRechargeTriggered when balance dips below threshold and auto-recharge is enabled', async () => {
      mockWalletFindUnique.mockResolvedValue({
        id: walletId,
        organizationId: orgId,
        balanceCents: 2010,
        autoRechargeEnabled: true,
        thresholdCents: 2000,
        rechargeAmountCents: 10000,
      });

      mockWalletUpdateMany.mockResolvedValueOnce({ count: 1 });
      mockLedgerEntryCreate.mockResolvedValueOnce({ id: 'ledger_entry_2' });
      mockWalletFindUniqueOrThrow.mockResolvedValueOnce({
        id: walletId,
        balanceCents: 1950, // Dips below 2000
        autoRechargeEnabled: true,
        thresholdCents: 2000,
        rechargeAmountCents: 10000,
      });

      const result = await checkAndDebitWallet({
        organizationId: orgId,
        serviceCategory: 'SMS',
        amountCents: 60,
        description: 'SMS VIP sequence',
      });

      expect(result.success).toBe(true);
      expect(result.autoRechargeTriggered).toBe(true);
    });
  });

  describe('creditWallet', () => {
    it('credits balance and writes CREDIT entry in Ledger', async () => {
      mockWalletFindUnique.mockResolvedValue({
        id: walletId,
        organizationId: orgId,
        balanceCents: 500,
      });

      mockWalletUpdate.mockResolvedValueOnce({
        id: walletId,
        balanceCents: 10500,
      });

      mockLedgerEntryCreate.mockResolvedValueOnce({
        id: 'ledger_credit_1',
      });

      const res = await creditWallet({
        organizationId: orgId,
        amountCents: 10000,
        description: 'Recharge Wave Mobile Money (+10 000 XOF)',
      });

      expect(res.success).toBe(true);
      expect(res.newBalanceCents).toBe(10500);
      expect(res.ledgerEntryId).toBe('ledger_credit_1');
      expect(mockWalletUpdate).toHaveBeenCalledWith({
        where: { id: walletId },
        data: { balanceCents: { increment: 10000 } },
      });
      expect(mockLedgerEntryCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          walletId,
          type: 'CREDIT',
          amountCents: 10000,
        }),
      });
    });

    it('rejects credit amounts <= 0', async () => {
      await expect(
        creditWallet({
          organizationId: orgId,
          amountCents: 0,
          description: 'Invalid top-up',
        }),
      ).rejects.toThrow('Le montant de crédit doit être supérieur à 0.');
    });
  });

  describe('getWalletStatement', () => {
    it('retrieves the wallet and recent transactions ordered by createdAt desc', async () => {
      mockWalletFindUnique.mockResolvedValue({
        id: walletId,
        organizationId: orgId,
        balanceCents: 15000,
      });

      mockLedgerEntryFindMany.mockResolvedValueOnce([
        { id: 'entry_1', walletId, amountCents: 10000, type: 'CREDIT' },
        { id: 'entry_2', walletId, amountCents: 60, type: 'DEBIT' },
      ]);

      const statement = await getWalletStatement(orgId, 25);

      expect(statement.wallet.id).toBe(walletId);
      expect(statement.transactions).toHaveLength(2);
      expect(mockLedgerEntryFindMany).toHaveBeenCalledWith({
        where: { walletId },
        orderBy: { createdAt: 'desc' },
        take: 25,
      });
    });
  });

  describe('executeWithBilling Interceptor', () => {
    it('debits wallet in advance and executes operator action returning profit margins', async () => {
      mockWalletFindUnique.mockResolvedValue({
        id: walletId,
        organizationId: orgId,
        balanceCents: 5000,
        autoRechargeEnabled: false,
      });

      mockWalletUpdateMany.mockResolvedValueOnce({ count: 1 });
      mockLedgerEntryCreate.mockResolvedValueOnce({ id: 'ledger_intercept_1' });
      mockWalletFindUniqueOrThrow.mockResolvedValueOnce({
        id: walletId,
        balanceCents: 4940,
        autoRechargeEnabled: false,
      });

      const fakeProviderCall = vi.fn().mockResolvedValue({ messageId: 'msg_twilio_123' });

      const execResult = await executeWithBilling({
        organizationId: orgId,
        serviceCategory: 'SMS',
        units: 1, // 1 segment SMS = 20 provider cost, 60 billed, 40 profit
        description: 'Notification Prospect Interceptor',
        action: fakeProviderCall,
      });

      expect(fakeProviderCall).toHaveBeenCalledTimes(1);
      expect(execResult.result).toEqual({ messageId: 'msg_twilio_123' });
      expect(execResult.billedCents).toBe(60);
      expect(execResult.providerCostCents).toBe(20);
      expect(execResult.syncrolumProfitCents).toBe(40);
      expect(execResult.remainingBalanceCents).toBe(4940);
    });

    it('aborts operation before calling provider if wallet has insufficient balance', async () => {
      mockWalletFindUnique.mockResolvedValue({
        id: walletId,
        organizationId: orgId,
        balanceCents: 10,
        autoRechargeEnabled: false,
      });
      mockWalletUpdateMany.mockResolvedValueOnce({ count: 0 }); // Fails

      const fakeProviderCall = vi.fn();

      await expect(
        executeWithBilling({
          organizationId: orgId,
          serviceCategory: 'SMS',
          units: 1, // 60 XOF required
          description: 'Envoi SMS',
          action: fakeProviderCall,
        }),
      ).rejects.toThrow(WalletFundsExhaustedError);

      expect(fakeProviderCall).not.toHaveBeenCalled();
    });
  });
});
