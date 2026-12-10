// ADMIN-ORDER-CANCEL tests — POST /api/admin/orders/[id]/cancel.
//
// Covers:
//   - Happy path: PENDING → CANCELLED + audit row written in the same tx
//   - 404 ORDER_NOT_FOUND
//   - 409 ORDER_NOT_CANCELLABLE (status != PENDING at Phase 1)
//   - 409 ORDER_NOT_CANCELLABLE (race: Phase 1 PENDING, Phase 2 updateMany count=0)
//   - 400 VALIDATION_FAILED (missing reason)
//   - 403 CSRF reject (short-circuits before auth / DB)
//   - 403 non-SUPERADMIN (requireSuperadmin bails)
//   - 429 rate-limit short-circuit
import { prismaMock } from '@/test-utils/prisma-mock';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';
import { seedSuperadmin } from '@/test-utils/admin-fixtures';

vi.mock('@/lib/server/middleware', () => ({
  requireSuperadmin: vi.fn(),
}));

vi.mock('@/lib/server/middleware/rate-limit-by-userid', () => ({
  enforceAdminRateLimit: vi.fn(),
}));

vi.mock('@/lib/server/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/server/auth')>('@/lib/server/auth');
  return {
    ...actual,
    verifyCsrf: vi.fn(),
  };
});

vi.mock('@/lib/server/admin/audit', () => ({
  logAdminAction: vi.fn().mockResolvedValue(undefined),
}));

import { requireSuperadmin } from '@/lib/server/middleware';
import { enforceAdminRateLimit } from '@/lib/server/middleware/rate-limit-by-userid';
import { verifyCsrf } from '@/lib/server/auth';
import { logAdminAction } from '@/lib/server/admin/audit';
import { POST } from './route';

const mockRequireSuperadmin = vi.mocked(requireSuperadmin);
const mockEnforceAdminRateLimit = vi.mocked(enforceAdminRateLimit);
const mockVerifyCsrf = vi.mocked(verifyCsrf);
const mockLogAdminAction = vi.mocked(logAdminAction);

const superadmin = seedSuperadmin({ id: 'superadmin_1', email: 'superadmin@test.local' });
const superadminCtx = {
  user: { sub: superadmin.id, email: superadmin.email },
  admin: { id: superadmin.id, email: superadmin.email, role: 'SUPERADMIN' as const },
};

function makePost(url: string, body: unknown): NextRequest {
  return new NextRequest(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function ctxWith(id: string): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id }) };
}

const PENDING_ORDER = {
  id: 'o_1',
  userId: 'u_1',
  amount: 2500,
  currency: 'XOF',
  status: 'PENDING',
  provider: 'stripe',
  providerChargeId: 'cs_test_1',
};

const CANCELLED_ORDER = {
  ...PENDING_ORDER,
  status: 'CANCELLED',
  createdAt: new Date('2026-12-10T05:00:00.000Z'),
  expiresAt: new Date('2026-12-11T05:00:00.000Z'),
};

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireSuperadmin.mockResolvedValue(superadminCtx);
  mockEnforceAdminRateLimit.mockResolvedValue(null);
  mockVerifyCsrf.mockReturnValue(null);

  // Prisma $transaction default: pass tx == prismaMock itself so nested
  // tx.order.* / tx.adminAction.* calls hit the mock.
  prismaMock.$transaction.mockImplementation(
    async (cb: (tx: typeof prismaMock) => Promise<unknown>) => cb(prismaMock),
  );
});

describe('POST /api/admin/orders/[id]/cancel', () => {
  it('cancels a PENDING order, writes audit, returns 200', async () => {
    prismaMock.order.findUnique.mockResolvedValueOnce(PENDING_ORDER as never);
    prismaMock.order.updateMany.mockResolvedValueOnce({ count: 1 } as never);
    prismaMock.order.findUnique.mockResolvedValueOnce(CANCELLED_ORDER as never);

    const res = await POST(
      makePost('http://test/api/admin/orders/o_1/cancel', { reason: 'Customer asked by phone' }),
      ctxWith('o_1'),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { order: { id: string; status: string } };
    expect(body.order.id).toBe('o_1');
    expect(body.order.status).toBe('CANCELLED');

    // Conditional updateMany with status=PENDING guard
    const updateArgs = prismaMock.order.updateMany.mock.calls[0]?.[0];
    expect(updateArgs?.where).toEqual({ id: 'o_1', status: 'PENDING' });
    expect(updateArgs?.data).toEqual({ status: 'CANCELLED' });

    // Audit row written with the superadmin as actor + previousStatus=PENDING
    expect(mockLogAdminAction).toHaveBeenCalledTimes(1);
    const auditArgs = mockLogAdminAction.mock.calls[0]?.[1];
    expect(auditArgs?.actorId).toBe('superadmin_1');
    expect(auditArgs?.action).toBe('order.cancel');
    expect(auditArgs?.targetType).toBe('Order');
    expect(auditArgs?.targetId).toBe('o_1');
    expect(auditArgs?.metadata).toMatchObject({
      orderId: 'o_1',
      amount: 2500,
      currency: 'XOF',
      provider: 'stripe',
      reason: 'Customer asked by phone',
      previousStatus: 'PENDING',
    });
  });

  it('returns 404 ORDER_NOT_FOUND for missing order', async () => {
    prismaMock.order.findUnique.mockResolvedValueOnce(null as never);

    const res = await POST(
      makePost('http://test/api/admin/orders/missing/cancel', { reason: 'test' }),
      ctxWith('missing'),
    );
    expect(res.status).toBe(404);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe('ORDER_NOT_FOUND');
    expect(prismaMock.order.updateMany).not.toHaveBeenCalled();
    expect(mockLogAdminAction).not.toHaveBeenCalled();
  });

  it('returns 409 ORDER_NOT_CANCELLABLE when status != PENDING (Phase 1 guard)', async () => {
    prismaMock.order.findUnique.mockResolvedValueOnce({
      ...PENDING_ORDER,
      status: 'PAID',
    } as never);

    const res = await POST(
      makePost('http://test/api/admin/orders/o_1/cancel', { reason: 'test' }),
      ctxWith('o_1'),
    );
    expect(res.status).toBe(409);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe('ORDER_NOT_CANCELLABLE');
    expect(prismaMock.order.updateMany).not.toHaveBeenCalled();
    expect(mockLogAdminAction).not.toHaveBeenCalled();
  });

  it('returns 409 ORDER_NOT_CANCELLABLE on race (Phase 2 updateMany count=0)', async () => {
    // Phase 1 sees PENDING, Phase 2 updateMany returns count=0 because
    // a webhook flipped the status between the two queries.
    prismaMock.order.findUnique.mockResolvedValueOnce(PENDING_ORDER as never);
    prismaMock.order.updateMany.mockResolvedValueOnce({ count: 0 } as never);

    const res = await POST(
      makePost('http://test/api/admin/orders/o_1/cancel', { reason: 'test' }),
      ctxWith('o_1'),
    );
    expect(res.status).toBe(409);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe('ORDER_NOT_CANCELLABLE');
    // Audit row MUST NOT be written when count=0 (no state change)
    expect(mockLogAdminAction).not.toHaveBeenCalled();
  });

  it('returns 400 VALIDATION_FAILED when reason is missing', async () => {
    const res = await POST(makePost('http://test/api/admin/orders/o_1/cancel', {}), ctxWith('o_1'));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe('VALIDATION_FAILED');
    expect(prismaMock.order.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.order.updateMany).not.toHaveBeenCalled();
  });

  it('short-circuits with 403 on CSRF failure (before auth, before DB)', async () => {
    mockVerifyCsrf.mockReturnValueOnce(
      NextResponse.json({ error: 'CSRF_FAILED' }, { status: 403 }),
    );
    const res = await POST(
      makePost('http://test/api/admin/orders/o_1/cancel', { reason: 'test' }),
      ctxWith('o_1'),
    );
    expect(res.status).toBe(403);
    expect(mockRequireSuperadmin).not.toHaveBeenCalled();
    expect(prismaMock.order.findUnique).not.toHaveBeenCalled();
  });

  it('short-circuits with 403 when requireSuperadmin bails', async () => {
    mockRequireSuperadmin.mockResolvedValueOnce(
      NextResponse.json({ error: 'SUPERADMIN_REQUIRED' }, { status: 403 }),
    );
    const res = await POST(
      makePost('http://test/api/admin/orders/o_1/cancel', { reason: 'test' }),
      ctxWith('o_1'),
    );
    expect(res.status).toBe(403);
    expect(prismaMock.order.findUnique).not.toHaveBeenCalled();
  });

  it('short-circuits with 429 when rate limit is exceeded', async () => {
    mockEnforceAdminRateLimit.mockResolvedValueOnce(
      NextResponse.json({ error: 'TOO_MANY_REQUESTS' }, { status: 429 }),
    );
    const res = await POST(
      makePost('http://test/api/admin/orders/o_1/cancel', { reason: 'test' }),
      ctxWith('o_1'),
    );
    expect(res.status).toBe(429);
    expect(prismaMock.order.findUnique).not.toHaveBeenCalled();
  });
});
