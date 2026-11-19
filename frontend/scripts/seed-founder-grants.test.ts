import { describe, it, expect, vi } from 'vitest';
import { seedFounderGrants } from './seed-founder-grants';

describe('Founder Grants Provisioning Script (seed-founder-grants.ts)', () => {
  it('skips organizations that already received a launch grant', async () => {
    const mockClient = {
      organization: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'org_1', name: 'Elite Business', plan: 'INFINITY' },
          { id: 'org_2', name: 'New Tenant', plan: 'STARTER' },
        ]),
      },
      wallet: {
        findUnique: vi.fn().mockImplementation(({ where }) => {
          if (where.organizationId_currency.organizationId === 'org_1') {
            return Promise.resolve({
              id: 'w_1',
              balanceCents: 15_000,
              ledgerEntries: [{ id: 'le_1', description: 'Dotation de lancement' }],
            });
          }
          return Promise.resolve(null);
        }),
      },
      $transaction: vi.fn().mockImplementation(async (callback) => {
        const tx = {
          wallet: {
            upsert: vi.fn().mockResolvedValue({ id: 'w_2', balanceCents: 5_000 }),
          },
          ledgerEntry: {
            create: vi.fn().mockResolvedValue({ id: 'le_2' }),
          },
        };
        return callback(tx);
      }),
    };

    const result = await seedFounderGrants(mockClient, { isDryRun: false });

    expect(result.analyzedCount).toBe(2);
    expect(result.skippedCount).toBe(1);
    expect(result.creditedCount).toBe(1);
    expect(result.errorCount).toBe(0);
    expect(mockClient.$transaction).toHaveBeenCalledTimes(1);
  });

  it('runs safely in dry-run mode without triggering transactions', async () => {
    const mockClient = {
      organization: {
        findMany: vi
          .fn()
          .mockResolvedValue([{ id: 'org_fresh', name: 'Fresh Org', plan: 'STARTER' }]),
      },
      wallet: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
      $transaction: vi.fn(),
    };

    const result = await seedFounderGrants(mockClient, { isDryRun: true });

    expect(result.analyzedCount).toBe(1);
    expect(result.creditedCount).toBe(1);
    expect(result.skippedCount).toBe(0);
    expect(mockClient.$transaction).not.toHaveBeenCalled();
  });
});
