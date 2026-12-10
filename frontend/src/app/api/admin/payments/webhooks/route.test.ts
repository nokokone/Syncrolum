// ADMIN-WEBHOOK-FEED tests — mirrors /api/admin/outbox pattern.
//
// The webhookLog table has shape { id, provider, externalId, eventType,
// payload, processedAt, createdAt }. These tests cover the admin feed's
// filters (provider, eventType, processed), pagination, auth gating and
// rate-limit short-circuit.
import { prismaMock } from '@/test-utils/prisma-mock';
import { mockNextCookies, __cookieStore } from '@/test-utils/mock-cookies';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { seedAdmin } from '@/test-utils/admin-fixtures';
import type { WebhookLog } from '@prisma/client';

mockNextCookies();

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

const admin = seedAdmin({ id: 'admin-1', email: 'admin@test.local' });
const adminCtx = {
  user: { sub: admin.id, email: admin.email },
  admin: { id: admin.id, email: admin.email, role: 'ADMIN' as const },
};

function makeGet(url: string): NextRequest {
  return new NextRequest(url, { method: 'GET' });
}

const FROZEN_NOW = new Date('2026-12-10T05:00:00.000Z');

function seedWebhook(
  overrides: Partial<WebhookLog> & { id: string; provider?: string } = { id: 'wl-x' },
): WebhookLog {
  return {
    id: overrides.id,
    provider: overrides.provider ?? 'stripe',
    externalId: overrides.externalId ?? `evt_${overrides.id}`,
    eventType: overrides.eventType ?? 'checkout.session.completed',
    payload: overrides.payload ?? {},
    // Explicit `in` check so an intentional null is preserved (?? would
    // replace null with the default).
    processedAt: 'processedAt' in overrides ? (overrides.processedAt ?? null) : FROZEN_NOW,
    createdAt: overrides.createdAt ?? FROZEN_NOW,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  __cookieStore.clear();
  mockRequireAdmin.mockResolvedValue(adminCtx);
  mockEnforceAdminRateLimit.mockResolvedValue(null);
});

describe('/api/admin/payments/webhooks', () => {
  it('GET returns paginated WebhookLog rows with DTO shape (no payload)', async () => {
    const rows = [
      seedWebhook({ id: 'wl-1', provider: 'stripe', eventType: 'checkout.session.completed' }),
      seedWebhook({ id: 'wl-2', provider: 'paypal', eventType: 'PAYMENT.CAPTURE.COMPLETED' }),
      seedWebhook({ id: 'wl-3', provider: 'saspay', processedAt: null }),
    ];
    prismaMock.webhookLog.findMany.mockResolvedValue(rows as never);

    const res = await GET(makeGet('http://test/api/admin/payments/webhooks'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items).toHaveLength(3);
    expect(body.items[0]).not.toHaveProperty('payload'); // kept out of listings
    expect(body.items[0]).toEqual(
      expect.objectContaining({
        id: 'wl-1',
        provider: 'stripe',
        eventType: 'checkout.session.completed',
        processedAt: expect.any(String),
        createdAt: expect.any(String),
      }),
    );
    expect(body.items[2].processedAt).toBeNull();
    // Sort: createdAt DESC, id DESC
    const args = prismaMock.webhookLog.findMany.mock.calls[0]?.[0];
    expect(args?.orderBy).toEqual([{ createdAt: 'desc' }, { id: 'desc' }]);
  });

  it('GET filters by provider (lowercase, whitelist)', async () => {
    prismaMock.webhookLog.findMany.mockResolvedValue([] as never);

    await GET(makeGet('http://test/api/admin/payments/webhooks?provider=stripe'));
    let args = prismaMock.webhookLog.findMany.mock.calls[0]?.[0];
    expect((args?.where as Record<string, unknown> | undefined)?.provider).toBe('stripe');

    await GET(makeGet('http://test/api/admin/payments/webhooks?provider=PAYPAL'));
    args = prismaMock.webhookLog.findMany.mock.calls[1]?.[0];
    expect((args?.where as Record<string, unknown> | undefined)?.provider).toBe('paypal');

    // Invalid provider is ignored
    await GET(makeGet('http://test/api/admin/payments/webhooks?provider=venmo'));
    args = prismaMock.webhookLog.findMany.mock.calls[2]?.[0];
    expect((args?.where as Record<string, unknown> | undefined)?.provider).toBeUndefined();
  });

  it('GET filters by eventType substring', async () => {
    prismaMock.webhookLog.findMany.mockResolvedValue([] as never);

    await GET(
      makeGet('http://test/api/admin/payments/webhooks?eventType=checkout.session.completed'),
    );
    const args = prismaMock.webhookLog.findMany.mock.calls[0]?.[0];
    expect((args?.where as Record<string, unknown> | undefined)?.eventType).toBe(
      'checkout.session.completed',
    );
  });

  it('GET filters by processed = processed (processedAt NOT null)', async () => {
    prismaMock.webhookLog.findMany.mockResolvedValue([] as never);
    await GET(makeGet('http://test/api/admin/payments/webhooks?processed=processed'));
    const args = prismaMock.webhookLog.findMany.mock.calls[0]?.[0];
    const where = args?.where as Record<string, unknown> | undefined;
    expect(where?.processedAt).toEqual({ not: null });
  });

  it('GET filters by processed = pending (processedAt null)', async () => {
    prismaMock.webhookLog.findMany.mockResolvedValue([] as never);
    await GET(makeGet('http://test/api/admin/payments/webhooks?processed=pending'));
    const args = prismaMock.webhookLog.findMany.mock.calls[0]?.[0];
    const where = args?.where as Record<string, unknown> | undefined;
    expect(where?.processedAt).toBeNull();
  });

  it('GET applies pagination with limit and nextCursor', async () => {
    // Seed 11 rows so limit=10 surfaces a nextCursor.
    const rows = Array.from({ length: 11 }, (_, i) => seedWebhook({ id: `wl-${i}` }));
    prismaMock.webhookLog.findMany.mockResolvedValue(rows as never);

    const res = await GET(makeGet('http://test/api/admin/payments/webhooks?limit=10'));
    const body = await res.json();
    expect(body.items).toHaveLength(10);
    expect(body.nextCursor).not.toBeNull();
    const args = prismaMock.webhookLog.findMany.mock.calls[0]?.[0];
    expect(args?.take).toBe(11);
  });

  it('GET returns 401/403 when requireAdmin bails', async () => {
    mockRequireAdmin.mockResolvedValueOnce(
      NextResponse.json(
        { error: 'ADMIN_REQUIRED', message: 'Admin access required' },
        { status: 403 },
      ),
    );
    const res = await GET(makeGet('http://test/api/admin/payments/webhooks'));
    expect(res.status).toBe(403);
    expect(prismaMock.webhookLog.findMany).not.toHaveBeenCalled();
  });

  it('GET short-circuits when admin rate limit is exceeded', async () => {
    mockEnforceAdminRateLimit.mockResolvedValueOnce(
      NextResponse.json({ error: 'TOO_MANY_REQUESTS' }, { status: 429 }),
    );
    const res = await GET(makeGet('http://test/api/admin/payments/webhooks'));
    expect(res.status).toBe(429);
    expect(prismaMock.webhookLog.findMany).not.toHaveBeenCalled();
  });

  it('GET response includes x-request-id header', async () => {
    prismaMock.webhookLog.findMany.mockResolvedValue([] as never);
    const res = await GET(makeGet('http://test/api/admin/payments/webhooks'));
    expect(res.headers.get('x-request-id')).toBeTruthy();
  });

  it('GET combines filters (provider + processed + eventType)', async () => {
    prismaMock.webhookLog.findMany.mockResolvedValue([] as never);
    await GET(
      makeGet(
        'http://test/api/admin/payments/webhooks?provider=paypal&processed=processed&eventType=PAYMENT.CAPTURE.COMPLETED',
      ),
    );
    const args = prismaMock.webhookLog.findMany.mock.calls[0]?.[0];
    const where = args?.where as Record<string, unknown> | undefined;
    expect(where?.provider).toBe('paypal');
    expect(where?.eventType).toBe('PAYMENT.CAPTURE.COMPLETED');
    expect(where?.processedAt).toEqual({ not: null });
  });
});

describe('source invariants', () => {
  it("route source contains runtime='nodejs' and withRequestContext", () => {
    const src = fs.readFileSync(path.join(__dirname, 'route.ts'), 'utf8');
    expect(src).toMatch(/export\s+const\s+runtime\s*=\s*['"]nodejs['"]/);
    expect(src).toContain('withRequestContext');
  });
});
