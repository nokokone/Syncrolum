// ADMIN-BREAKER-RESET tests — POST /api/admin/payments/breaker/[provider]/reset
//
// Covers:
//   - Happy path: Redis DEL on 3 keys + logAdminAction + 200 { ok, deleted }
//   - 400 INVALID_PROVIDER on unknown provider
//   - 503 REDIS_UNAVAILABLE when getRedis returns null
//   - 502 REDIS_ERROR when DEL throws
//   - 403 CSRF reject (short-circuits before auth)
//   - 403 non-SUPERADMIN
//   - 429 rate-limit short-circuit
// Side-effect import: prisma-mock registers vi.mock('@/lib/server/prisma')
// at module level so logAdminAction's `prisma` import is safe to use.
import '@/test-utils/prisma-mock';
import { mockNextCookies, __cookieStore } from '@/test-utils/mock-cookies';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';
import { seedSuperadmin } from '@/test-utils/admin-fixtures';

mockNextCookies();

vi.mock('@/lib/server/middleware', () => ({
  requireSuperadmin: vi.fn(),
}));
vi.mock('@/lib/server/middleware/rate-limit-by-userid', () => ({
  enforceAdminRateLimit: vi.fn(),
}));
vi.mock('@/lib/server/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/server/auth')>('@/lib/server/auth');
  return { ...actual, verifyCsrf: vi.fn() };
});
vi.mock('@/lib/server/admin/audit', () => ({
  logAdminAction: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('@/lib/server/redis', () => ({ getRedis: vi.fn() }));

import { requireSuperadmin } from '@/lib/server/middleware';
import { enforceAdminRateLimit } from '@/lib/server/middleware/rate-limit-by-userid';
import { verifyCsrf } from '@/lib/server/auth';
import { logAdminAction } from '@/lib/server/admin/audit';
import { getRedis } from '@/lib/server/redis';
import { POST } from './route';

const mockRequireSuperadmin = vi.mocked(requireSuperadmin);
const mockEnforceAdminRateLimit = vi.mocked(enforceAdminRateLimit);
const mockVerifyCsrf = vi.mocked(verifyCsrf);
const mockLogAdminAction = vi.mocked(logAdminAction);
const mockGetRedis = vi.mocked(getRedis);

const superadmin = seedSuperadmin({ id: 'superadmin_1', email: 'superadmin@test.local' });
const superadminCtx = {
  user: { sub: superadmin.id, email: superadmin.email },
  admin: { id: superadmin.id, email: superadmin.email, role: 'SUPERADMIN' as const },
};

function makePost(provider: string): NextRequest {
  return new NextRequest(`http://test/api/admin/payments/breaker/${provider}/reset`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  });
}

function ctxWith(provider: string): { params: Promise<{ provider: string }> } {
  return { params: Promise.resolve({ provider }) };
}

beforeEach(() => {
  vi.clearAllMocks();
  __cookieStore.clear();
  mockRequireSuperadmin.mockResolvedValue(superadminCtx);
  mockEnforceAdminRateLimit.mockResolvedValue(null);
  mockVerifyCsrf.mockReturnValue(null);
});

describe('POST /api/admin/payments/breaker/[provider]/reset', () => {
  it('DELs the 3 Redis keys + logs audit + returns 200', async () => {
    const mockDel = vi.fn().mockResolvedValue(3);
    mockGetRedis.mockReturnValue({ del: mockDel } as never);

    const res = await POST(makePost('stripe'), ctxWith('stripe'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ ok: true, provider: 'stripe', deleted: 3 });

    expect(mockDel).toHaveBeenCalledWith(
      'circuit:stripe.charge:openedAt',
      'circuit:stripe.charge:failures',
      'circuit:stripe.charge:probe',
    );

    expect(mockLogAdminAction).toHaveBeenCalledTimes(1);
    const auditArgs = mockLogAdminAction.mock.calls[0]?.[1];
    expect(auditArgs?.actorId).toBe('superadmin_1');
    expect(auditArgs?.action).toBe('breaker.reset');
    expect(auditArgs?.targetType).toBe('CircuitBreaker');
    expect(auditArgs?.targetId).toBe('stripe.charge');
    expect(auditArgs?.metadata).toEqual({ provider: 'stripe', deleted: 3 });
  });

  it('is idempotent (returns ok=true, deleted=0 when no keys existed)', async () => {
    const mockDel = vi.fn().mockResolvedValue(0);
    mockGetRedis.mockReturnValue({ del: mockDel } as never);

    const res = await POST(makePost('paypal'), ctxWith('paypal'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ ok: true, provider: 'paypal', deleted: 0 });
    // Audit row is still written — operator took the deliberate action
    expect(mockLogAdminAction).toHaveBeenCalledTimes(1);
  });

  it('accepts uppercase provider (normalized to lowercase)', async () => {
    const mockDel = vi.fn().mockResolvedValue(3);
    mockGetRedis.mockReturnValue({ del: mockDel } as never);
    const res = await POST(makePost('SASPAY'), ctxWith('SASPAY'));
    expect(res.status).toBe(200);
    expect(mockDel).toHaveBeenCalledWith(
      'circuit:saspay.charge:openedAt',
      'circuit:saspay.charge:failures',
      'circuit:saspay.charge:probe',
    );
  });

  it('returns 400 INVALID_PROVIDER for unknown provider', async () => {
    mockGetRedis.mockReturnValue({ del: vi.fn() } as never);
    const res = await POST(makePost('venmo'), ctxWith('venmo'));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe('INVALID_PROVIDER');
    expect(mockLogAdminAction).not.toHaveBeenCalled();
  });

  it('returns 503 REDIS_UNAVAILABLE when Upstash is absent', async () => {
    mockGetRedis.mockReturnValue(null);
    const res = await POST(makePost('stripe'), ctxWith('stripe'));
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.error).toBe('REDIS_UNAVAILABLE');
    expect(mockLogAdminAction).not.toHaveBeenCalled();
  });

  it('returns 502 REDIS_ERROR when DEL throws', async () => {
    const mockDel = vi.fn().mockRejectedValue(new Error('connection reset'));
    mockGetRedis.mockReturnValue({ del: mockDel } as never);
    const res = await POST(makePost('stripe'), ctxWith('stripe'));
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.error).toBe('REDIS_ERROR');
    expect(mockLogAdminAction).not.toHaveBeenCalled();
  });

  it('short-circuits with 403 on CSRF failure (before auth, before Redis)', async () => {
    mockVerifyCsrf.mockReturnValueOnce(
      NextResponse.json({ error: 'CSRF_FAILED' }, { status: 403 }),
    );
    const res = await POST(makePost('stripe'), ctxWith('stripe'));
    expect(res.status).toBe(403);
    expect(mockRequireSuperadmin).not.toHaveBeenCalled();
    expect(mockGetRedis).not.toHaveBeenCalled();
  });

  it('short-circuits with 403 when requireSuperadmin bails', async () => {
    mockRequireSuperadmin.mockResolvedValueOnce(
      NextResponse.json({ error: 'SUPERADMIN_REQUIRED' }, { status: 403 }),
    );
    const res = await POST(makePost('stripe'), ctxWith('stripe'));
    expect(res.status).toBe(403);
    expect(mockGetRedis).not.toHaveBeenCalled();
  });

  it('short-circuits with 429 when rate limit is exceeded', async () => {
    mockEnforceAdminRateLimit.mockResolvedValueOnce(
      NextResponse.json({ error: 'TOO_MANY_REQUESTS' }, { status: 429 }),
    );
    const res = await POST(makePost('stripe'), ctxWith('stripe'));
    expect(res.status).toBe(429);
    expect(mockGetRedis).not.toHaveBeenCalled();
  });
});
