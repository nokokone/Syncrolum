import { describe, it, expect, beforeEach, vi } from 'vitest';
import { debitWalletAtomically } from './wallet-service';
import { prisma } from '@/lib/server/prisma';

const mockUpdateMany = vi.fn();
const mockFindUnique = vi.fn();
const mockLedgerCreate = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    $transaction: vi.fn(),
    wallet: {
      updateMany: (...args: unknown[]) => mockUpdateMany(...args),
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
    },
    ledgerEntry: {
      create: (...args: unknown[]) => mockLedgerCreate(...args),
    },
  },
}));

describe('WalletService (F-01/F-02) : Moteur de débit transactionnel atomique', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects debit amounts <= 0', async () => {
    await expect(debitWalletAtomically('org_1', 0, 'ref_123')).rejects.toThrow(
      'Le montant du débit doit être supérieur à zéro.',
    );
    await expect(debitWalletAtomically('org_1', -500, 'ref_123')).rejects.toThrow(
      'Le montant du débit doit être supérieur à zéro.',
    );
  });

  it('throws error when balance is insufficient or wallet does not exist (Anti-Double-Spend guard)', async () => {
    // Simule l'échec de la condition SQL balanceCents >= amountCents
    mockUpdateMany.mockResolvedValueOnce({ count: 0 });

    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any, opts: any) => {
      expect(opts).toEqual({ isolationLevel: 'Serializable' });
      const tx = {
        wallet: { updateMany: mockUpdateMany, findUnique: mockFindUnique },
        ledgerEntry: { create: mockLedgerCreate },
      };
      return await fn(tx);
    });

    await expect(debitWalletAtomically('org_1', 5000, 'sms_batch_42')).rejects.toThrow(
      'Fonds insuffisants ou Wallet inexistant.',
    );

    expect(mockUpdateMany).toHaveBeenCalledWith({
      where: {
        organizationId: 'org_1',
        currency: 'XOF',
        balanceCents: { gte: 5000 },
      },
      data: {
        balanceCents: { decrement: 5000 },
      },
    });

    expect(mockLedgerCreate).not.toHaveBeenCalled();
  });

  it('successfully debits atomically under Serializable isolation and writes immutable LedgerEntry', async () => {
    mockUpdateMany.mockResolvedValueOnce({ count: 1 });
    mockFindUnique.mockResolvedValueOnce({
      id: 'wallet_uuid_999',
      organizationId: 'org_1',
      currency: 'XOF',
      balanceCents: 45000,
    });
    mockLedgerCreate.mockResolvedValueOnce({
      id: 'ledger_uuid_101',
      walletId: 'wallet_uuid_999',
      type: 'DEBIT',
      amountCents: 5000,
      status: 'COMPLETED',
      reference: 'sms_batch_42',
      createdAt: new Date('2026-11-18T06:45:00Z'),
    });

    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any, opts: any) => {
      expect(opts).toEqual({ isolationLevel: 'Serializable' });
      const tx = {
        wallet: { updateMany: mockUpdateMany, findUnique: mockFindUnique },
        ledgerEntry: { create: mockLedgerCreate },
      };
      return await fn(tx);
    });

    const result = await debitWalletAtomically('org_1', 5000, 'sms_batch_42');

    expect(result).toBeDefined();
    expect(result.id).toBe('ledger_uuid_101');
    expect(result.amountCents).toBe(5000);
    expect(result.status).toBe('COMPLETED');
    expect(result.reference).toBe('sms_batch_42');

    expect(mockUpdateMany).toHaveBeenCalledWith({
      where: {
        organizationId: 'org_1',
        currency: 'XOF',
        balanceCents: { gte: 5000 },
      },
      data: {
        balanceCents: { decrement: 5000 },
      },
    });

    expect(mockFindUnique).toHaveBeenCalledWith({
      where: {
        organizationId_currency: {
          organizationId: 'org_1',
          currency: 'XOF',
        },
      },
    });

    expect(mockLedgerCreate).toHaveBeenCalledWith({
      data: {
        walletId: 'wallet_uuid_999',
        type: 'DEBIT',
        amountCents: 5000,
        status: 'COMPLETED',
        reference: 'sms_batch_42',
      },
    });
  });
});
