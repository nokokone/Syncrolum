// ADMIN-PAYMENTS-OVERVIEW tests — single-snapshot payments dashboard
// endpoint.
//
// Covers:
//   - DTO shape (windows 24h + 7d + outbox + providersConfigured)
//   - Order aggregation (byStatus + byProvider + successRatePercent)
//   - Success rate formula: (PAID + REFUNDED) / (PAID + REFUNDED + FAILED
//     + CANCELLED + EXPIRED) × 100, 1-decimal, null on empty window
//   - Webhook aggregation (processed = total - pending)
//   - Outbox groupBy status
//   - Provider config detection from process.env
//   - Auth gates (403 non-admin) + rate limit (429) + x-request-id
import { prismaMock } from '@/test-utils/prisma-mock';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';
import { seedAdmin } from '@/test-utils/admin-fixtures';

vi.mock('@/lib/server/middleware', () => ({
  requireAdmin: vi.fn(),
}));

vi.mock('@/lib/server/middleware/rate-limit-by-userid', () => ({
  enforceAdminRateLimit: vi.fn(),
}));

import { requireAdmin } from '@/lib/server/middleware';
import { enforceAdminRateLimit } from '@/lib/server/middleware/rate-limit-by-userid';
import { GET } from './route';

const mockRequireAdmin = vi.mocked(requireAdmin);
const mockEnforceAdminRateLimit = vi.mocked(enforceAdminRateLimit);

const admin = seedAdmin({ id: 'admin_1', email: 'admin@test.local' });
const adminCtx = {
  user: { sub: admin.id, email: admin.email },
  admin: { id: admin.id, email: admin.email, role: 'ADMIN' as const },
};

function makeGet(url = 'http://test/api/admin/payments/overview'): NextRequest {
  return new NextRequest(url, { method: 'GET' });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireAdmin.mockResolvedValue(adminCtx);
  mockEnforceAdminRateLimit.mockResolvedValue(null);

  // Default: empty aggregations so every test can override selectively.
  // groupBy has a deeply-overloaded signature TypeScript can't narrow from
  // the mock — vi.mocked() casts it to a plain Mock.
  vi.mocked(prismaMock.order.groupBy).mockResolvedValue([] as never);
  vi.mocked(prismaMock.webhookLog.groupBy).mockResolvedValue([] as never);
  prismaMock.webhookLog.count.mockResolvedValue(0 as never);
  vi.mocked(prismaMock.outboxEvent.groupBy).mockResolvedValue([] as never);
});

afterEach(() => {
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.PAYPAL_CLIENT_ID;
  delete process.env.PAYPAL_CLIENT_SECRET;
  delete process.env.SASPAY_API_KEY;
  delete process.env.BICTORYS_API_KEY;
});

describe('GET /api/admin/payments/overview', () => {
  it('returns DTO shape with 24h + 7d windows, outbox, providersConfigured', async () => {
    const res = await GET(makeGet());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('generatedAt');
    expect(typeof body.generatedAt).toBe('string');
    expect(body.windows).toHaveProperty('24h');
    expect(body.windows).toHaveProperty('7d');
    expect(body.windows['24h']).toHaveProperty('since');
    expect(body.windows['24h'].orders).toMatchObject({
      total: 0,
      byStatus: { PENDING: 0, PAID: 0, CANCELLED: 0, EXPIRED: 0, FAILED: 0, REFUNDED: 0 },
      byProvider: { stripe: 0, paypal: 0, saspay: 0, bictorys: 0 },
      successRatePercent: null,
    });
    expect(body.outbox).toEqual({ PENDING: 0, SENT: 0, FAILED: 0, DEAD: 0 });
    expect(body.providersConfigured).toEqual({
      stripe: false,
      paypal: false,
      saspay: false,
      bictorys: false,
    });
  });

  it('aggregates orders byStatus + byProvider with success rate', async () => {
    // 24h: 9 PAID + 1 REFUNDED + 2 FAILED + 1 CANCELLED + 1 PENDING = 14 total
    // Success rate = (9 + 1) / (9 + 1 + 2 + 1 + 0) = 10/13 = 76.9%
    vi.mocked(prismaMock.order.groupBy).mockImplementation(((args: { by: string[] }) => {
      if (args.by[0] === 'status') {
        return Promise.resolve([
          { status: 'PAID', _count: { _all: 9 } },
          { status: 'REFUNDED', _count: { _all: 1 } },
          { status: 'FAILED', _count: { _all: 2 } },
          { status: 'CANCELLED', _count: { _all: 1 } },
          { status: 'PENDING', _count: { _all: 1 } },
        ]);
      }
      return Promise.resolve([
        { provider: 'stripe', _count: { _all: 8 } },
        { provider: 'paypal', _count: { _all: 4 } },
        { provider: 'saspay', _count: { _all: 2 } },
      ]);
    }) as never);

    const res = await GET(makeGet());
    const body = await res.json();
    expect(body.windows['24h'].orders.total).toBe(14);
    expect(body.windows['24h'].orders.byStatus.PAID).toBe(9);
    expect(body.windows['24h'].orders.byStatus.REFUNDED).toBe(1);
    expect(body.windows['24h'].orders.byStatus.FAILED).toBe(2);
    expect(body.windows['24h'].orders.byProvider.stripe).toBe(8);
    expect(body.windows['24h'].orders.byProvider.paypal).toBe(4);
    expect(body.windows['24h'].orders.byProvider.bictorys).toBe(0);
    expect(body.windows['24h'].orders.successRatePercent).toBe(76.9);
  });

  it('returns null success rate on an empty window (no verdict)', async () => {
    // Only PENDING orders — successRatePercent should be null, not 0
    vi.mocked(prismaMock.order.groupBy).mockImplementation(((args: { by: string[] }) => {
      if (args.by[0] === 'status') {
        return Promise.resolve([{ status: 'PENDING', _count: { _all: 5 } }]);
      }
      return Promise.resolve([{ provider: 'stripe', _count: { _all: 5 } }]);
    }) as never);
    const res = await GET(makeGet());
    const body = await res.json();
    expect(body.windows['24h'].orders.successRatePercent).toBeNull();
  });

  it('aggregates webhooks total/processed/pending with byProvider', async () => {
    vi.mocked(prismaMock.webhookLog.groupBy).mockResolvedValue([
      { provider: 'stripe', _count: { _all: 12 } },
      { provider: 'paypal', _count: { _all: 8 } },
      { provider: 'saspay', _count: { _all: 3 } },
    ] as never);
    prismaMock.webhookLog.count.mockResolvedValue(2 as never); // pending

    const res = await GET(makeGet());
    const body = await res.json();
    expect(body.windows['24h'].webhooks.total).toBe(23);
    expect(body.windows['24h'].webhooks.pending).toBe(2);
    expect(body.windows['24h'].webhooks.processed).toBe(21);
    expect(body.windows['24h'].webhooks.byProvider).toMatchObject({
      stripe: 12,
      paypal: 8,
      saspay: 3,
      bictorys: 0,
    });
  });

  it('groups outbox by status', async () => {
    vi.mocked(prismaMock.outboxEvent.groupBy).mockResolvedValue([
      { status: 'PENDING', _count: { _all: 4 } },
      { status: 'SENT', _count: { _all: 200 } },
      { status: 'FAILED', _count: { _all: 2 } },
      { status: 'DEAD', _count: { _all: 1 } },
    ] as never);
    const res = await GET(makeGet());
    const body = await res.json();
    expect(body.outbox).toEqual({ PENDING: 4, SENT: 200, FAILED: 2, DEAD: 1 });
  });

  it('detects provider configuration from env', async () => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_123';
    process.env.PAYPAL_CLIENT_ID = 'pp_id';
    process.env.PAYPAL_CLIENT_SECRET = 'pp_secret';
    // bictorys & saspay stay unset
    const res = await GET(makeGet());
    const body = await res.json();
    expect(body.providersConfigured).toEqual({
      stripe: true,
      paypal: true,
      saspay: false,
      bictorys: false,
    });
  });

  it('considers PayPal inert if only CLIENT_ID is set without SECRET', async () => {
    process.env.PAYPAL_CLIENT_ID = 'pp_id';
    // CLIENT_SECRET deliberately absent
    const res = await GET(makeGet());
    const body = await res.json();
    expect(body.providersConfigured.paypal).toBe(false);
  });

  it('propagates 403 from requireAdmin without DB hit', async () => {
    mockRequireAdmin.mockResolvedValueOnce(
      NextResponse.json({ error: 'ADMIN_REQUIRED' }, { status: 403 }),
    );
    const res = await GET(makeGet());
    expect(res.status).toBe(403);
    expect(prismaMock.order.groupBy).not.toHaveBeenCalled();
    expect(prismaMock.webhookLog.groupBy).not.toHaveBeenCalled();
    expect(prismaMock.outboxEvent.groupBy).not.toHaveBeenCalled();
  });

  it('short-circuits with 429 when rate limit is exceeded', async () => {
    mockEnforceAdminRateLimit.mockResolvedValueOnce(
      NextResponse.json({ error: 'TOO_MANY_REQUESTS' }, { status: 429 }),
    );
    const res = await GET(makeGet());
    expect(res.status).toBe(429);
    expect(prismaMock.order.groupBy).not.toHaveBeenCalled();
  });

  it('includes x-request-id + cache-control no-store headers', async () => {
    const res = await GET(makeGet());
    expect(res.headers.get('x-request-id')).toBeTruthy();
    expect(res.headers.get('cache-control')).toBe('private, no-store');
  });

  it('issues 5 aggregation queries in parallel (24h×2 + 7d×2 + outbox)', async () => {
    await GET(makeGet());
    // orders groupBy twice × 2 windows (byStatus + byProvider) = 4
    expect(prismaMock.order.groupBy).toHaveBeenCalledTimes(4);
    // webhookLog.groupBy + count once per window = 2 each
    expect(prismaMock.webhookLog.groupBy).toHaveBeenCalledTimes(2);
    expect(prismaMock.webhookLog.count).toHaveBeenCalledTimes(2);
    // outbox once total
    expect(prismaMock.outboxEvent.groupBy).toHaveBeenCalledTimes(1);
  });
});
