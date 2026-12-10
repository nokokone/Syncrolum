// ADMIN-BREAKER-STATE tests — GET /api/admin/payments/breaker
//
// Covers:
//   - DTO shape (generatedAt, redisAvailable, thresholds, providers[4])
//   - CLOSED (openedAt null)
//   - OPEN (openedAt < cooldown ago)
//   - HALF_OPEN (openedAt >= cooldown ago)
//   - failuresInWindow from ZCOUNT
//   - probeHeld from EXISTS
//   - Soft-fail per provider on Redis error (others still returned)
//   - Fallback DTO when Redis is null (redisAvailable=false)
//   - 403 non-admin + 429 rate-limit
//   - x-request-id + cache-control headers
import { mockNextCookies, __cookieStore } from '@/test-utils/mock-cookies';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';
import { seedAdmin } from '@/test-utils/admin-fixtures';

mockNextCookies();

vi.mock('@/lib/server/middleware', () => ({
  requireAdmin: vi.fn(),
}));
vi.mock('@/lib/server/middleware/rate-limit-by-userid', () => ({
  enforceAdminRateLimit: vi.fn(),
}));
vi.mock('@/lib/server/redis', () => ({
  getRedis: vi.fn(),
}));

import { requireAdmin } from '@/lib/server/middleware';
import { enforceAdminRateLimit } from '@/lib/server/middleware/rate-limit-by-userid';
import { getRedis } from '@/lib/server/redis';
import { GET } from './route';

const mockRequireAdmin = vi.mocked(requireAdmin);
const mockEnforceAdminRateLimit = vi.mocked(enforceAdminRateLimit);
const mockGetRedis = vi.mocked(getRedis);

const admin = seedAdmin({ id: 'admin_1', email: 'admin@test.local' });
const adminCtx = {
  user: { sub: admin.id, email: admin.email },
  admin: { id: admin.id, email: admin.email, role: 'ADMIN' as const },
};

function makeGet(): NextRequest {
  return new NextRequest('http://test/api/admin/payments/breaker', { method: 'GET' });
}

interface FakeRedis {
  get: ReturnType<typeof vi.fn>;
  zcount: ReturnType<typeof vi.fn>;
  exists: ReturnType<typeof vi.fn>;
}

function makeFakeRedis(overrides: Partial<FakeRedis> = {}): FakeRedis {
  return {
    get: vi.fn().mockResolvedValue(null),
    zcount: vi.fn().mockResolvedValue(0),
    exists: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  __cookieStore.clear();
  mockRequireAdmin.mockResolvedValue(adminCtx);
  mockEnforceAdminRateLimit.mockResolvedValue(null);
});

describe('GET /api/admin/payments/breaker', () => {
  it('returns DTO shape with 4 providers + thresholds + CLOSED by default', async () => {
    mockGetRedis.mockReturnValue(makeFakeRedis() as never);

    const res = await GET(makeGet());
    expect(res.status).toBe(200);
    const body = await res.json();

    expect(body).toHaveProperty('generatedAt');
    expect(body.redisAvailable).toBe(true);
    expect(body.thresholds).toEqual({
      failureThreshold: 5,
      windowMs: 30_000,
      cooldownMs: 60_000,
    });
    expect(body.providers).toHaveLength(4);
    expect(body.providers.map((p: { provider: string }) => p.provider)).toEqual([
      'stripe',
      'paypal',
      'saspay',
      'bictorys',
    ]);
    expect(body.providers[0]).toMatchObject({
      provider: 'stripe',
      breakerName: 'stripe.charge',
      state: 'CLOSED',
      openedAt: null,
      retryAt: null,
      failuresInWindow: 0,
      probeHeld: false,
    });
  });

  it('derives OPEN when openedAt < cooldownMs ago', async () => {
    const recentlyOpenedAt = Date.now() - 10_000; // 10s ago, cooldown=60s
    const fake = makeFakeRedis({
      get: vi.fn().mockImplementation((key: string): Promise<number | null> => {
        if (key === 'circuit:stripe.charge:openedAt') return Promise.resolve(recentlyOpenedAt);
        return Promise.resolve(null);
      }),
      zcount: vi.fn().mockResolvedValue(5),
    });
    mockGetRedis.mockReturnValue(fake as never);

    const res = await GET(makeGet());
    const body = await res.json();
    const stripe = body.providers.find((p: { provider: string }) => p.provider === 'stripe');
    expect(stripe.state).toBe('OPEN');
    expect(stripe.failuresInWindow).toBe(5);
    expect(stripe.openedAt).toBeTruthy();
    expect(stripe.retryAt).toBeTruthy();
    // retryAt = openedAt + 60s
    expect(new Date(stripe.retryAt).getTime() - recentlyOpenedAt).toBe(60_000);
  });

  it('derives HALF_OPEN when openedAt >= cooldownMs ago', async () => {
    const oldOpenedAt = Date.now() - 90_000; // 90s ago, cooldown=60s
    const fake = makeFakeRedis({
      get: vi.fn().mockImplementation((key: string): Promise<number | null> => {
        if (key === 'circuit:paypal.charge:openedAt') return Promise.resolve(oldOpenedAt);
        return Promise.resolve(null);
      }),
    });
    mockGetRedis.mockReturnValue(fake as never);

    const res = await GET(makeGet());
    const body = await res.json();
    const paypal = body.providers.find((p: { provider: string }) => p.provider === 'paypal');
    expect(paypal.state).toBe('HALF_OPEN');
  });

  it('reports probeHeld=true when EXISTS returns 1', async () => {
    const fake = makeFakeRedis({
      exists: vi.fn().mockImplementation((key: string): Promise<number> => {
        if (key === 'circuit:saspay.charge:probe') return Promise.resolve(1);
        return Promise.resolve(0);
      }),
    });
    mockGetRedis.mockReturnValue(fake as never);

    const res = await GET(makeGet());
    const body = await res.json();
    const saspay = body.providers.find((p: { provider: string }) => p.provider === 'saspay');
    expect(saspay.probeHeld).toBe(true);
    const stripe = body.providers.find((p: { provider: string }) => p.provider === 'stripe');
    expect(stripe.probeHeld).toBe(false);
  });

  it('soft-fails per provider on Redis error (others still returned)', async () => {
    const fake = makeFakeRedis({
      get: vi.fn().mockImplementation((key: string): Promise<unknown> => {
        if (key === 'circuit:bictorys.charge:openedAt') {
          return Promise.reject(new Error('upstash timeout'));
        }
        return Promise.resolve(null);
      }),
    });
    mockGetRedis.mockReturnValue(fake as never);

    const res = await GET(makeGet());
    expect(res.status).toBe(200);
    const body = await res.json();
    const bictorys = body.providers.find((p: { provider: string }) => p.provider === 'bictorys');
    expect(bictorys).toMatchObject({
      provider: 'bictorys',
      state: 'CLOSED',
      openedAt: null,
      failuresInWindow: 0,
    });
    // The 3 other providers still return healthy
    expect(body.providers.filter((p: { state: string }) => p.state === 'CLOSED')).toHaveLength(4);
  });

  it('reports redisAvailable=false when getRedis returns null', async () => {
    mockGetRedis.mockReturnValue(null);
    const res = await GET(makeGet());
    const body = await res.json();
    expect(body.redisAvailable).toBe(false);
    expect(body.providers).toHaveLength(4);
    expect(body.providers.every((p: { state: string }) => p.state === 'CLOSED')).toBe(true);
    // Thresholds still exposed so the UI can display them
    expect(body.thresholds.failureThreshold).toBe(5);
  });

  it('propagates 403 from requireAdmin without touching Redis', async () => {
    mockRequireAdmin.mockResolvedValueOnce(
      NextResponse.json({ error: 'ADMIN_REQUIRED' }, { status: 403 }),
    );
    const res = await GET(makeGet());
    expect(res.status).toBe(403);
    expect(mockGetRedis).not.toHaveBeenCalled();
  });

  it('short-circuits with 429 when rate limit is exceeded', async () => {
    mockEnforceAdminRateLimit.mockResolvedValueOnce(
      NextResponse.json({ error: 'TOO_MANY_REQUESTS' }, { status: 429 }),
    );
    const res = await GET(makeGet());
    expect(res.status).toBe(429);
    expect(mockGetRedis).not.toHaveBeenCalled();
  });

  it('sets x-request-id and cache-control no-store headers', async () => {
    mockGetRedis.mockReturnValue(makeFakeRedis() as never);
    const res = await GET(makeGet());
    expect(res.headers.get('x-request-id')).toBeTruthy();
    expect(res.headers.get('cache-control')).toBe('private, no-store');
  });
});
