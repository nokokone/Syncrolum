// V5.5 §F-C1 — unit tests for the usage helpers.
//
// We mock `@/lib/server/prisma` so the test doesn't need a real DB.
// The goal is to prove:
//  1. `dailyPeriod` / `monthlyPeriod` emit stable UTC keys.
//  2. `incrementUsage` short-circuits on invalid inputs instead of
//     writing garbage (empty orgId, non-positive delta, NaN).
//  3. `incrementUsage` calls Prisma's upsert with the expected shape.
//  4. A Prisma failure is swallowed (no throw), so the caller is never
//     cancelled by a usage write.
import { describe, it, expect, vi, beforeEach } from 'vitest';

const upsertMock = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    organizationUsage: {
      upsert: (...args: unknown[]) => upsertMock(...args),
    },
  },
}));

// Import after the mock so the helper binds to the stub.
const mod = await import('./index');
const { dailyPeriod, monthlyPeriod, incrementUsage } = mod;

beforeEach(() => {
  upsertMock.mockReset();
  upsertMock.mockResolvedValue(undefined);
});

describe('dailyPeriod / monthlyPeriod', () => {
  it('emits UTC YYYY-MM-DD', () => {
    expect(dailyPeriod(new Date(Date.UTC(2026, 11, 9, 23, 59)))).toBe('2026-12-09');
  });
  it('emits UTC YYYY-MM', () => {
    expect(monthlyPeriod(new Date(Date.UTC(2026, 0, 1, 0, 0)))).toBe('2026-01');
  });
});

describe('incrementUsage', () => {
  it('is a no-op when organizationId is missing', async () => {
    await incrementUsage('', 'sms', 1);
    expect(upsertMock).not.toHaveBeenCalled();
  });

  it('is a no-op when delta is not a positive integer', async () => {
    await incrementUsage('org1', 'sms', 0);
    await incrementUsage('org1', 'sms', -5);
    await incrementUsage('org1', 'sms', Number.NaN);
    await incrementUsage('org1', 'sms', Number.POSITIVE_INFINITY);
    expect(upsertMock).not.toHaveBeenCalled();
  });

  it('upserts with the composite unique key and BigInt amounts', async () => {
    await incrementUsage('org1', 'sms', 3, '2026-12-09');
    expect(upsertMock).toHaveBeenCalledTimes(1);
    const arg = upsertMock.mock.calls[0]?.[0] as {
      where: { organizationId_bucket_period: unknown };
      create: { count: bigint };
      update: { count: { increment: bigint } };
    };
    expect(arg.where.organizationId_bucket_period).toEqual({
      organizationId: 'org1',
      bucket: 'sms',
      period: '2026-12-09',
    });
    expect(arg.create.count).toBe(BigInt(3));
    expect(arg.update.count.increment).toBe(BigInt(3));
  });

  it('floors fractional deltas (e.g. a rounded token count)', async () => {
    await incrementUsage('org1', 'ai_tokens', 123.9);
    const arg = upsertMock.mock.calls[0]?.[0] as { create: { count: bigint } };
    expect(arg.create.count).toBe(BigInt(123));
  });

  it('swallows Prisma errors instead of throwing (caller must not be cancelled)', async () => {
    upsertMock.mockRejectedValueOnce(new Error('neon-pooler-timeout'));
    await expect(incrementUsage('org1', 'email', 1)).resolves.toBeUndefined();
  });
});
