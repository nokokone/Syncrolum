import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { bictorysFixtureRequest } from '@/test-utils/bictorys-mock';

const findUnique = vi.fn();
const create = vi.fn();
const update = vi.fn();
const orderFindUnique = vi.fn();
const orderFindFirst = vi.fn();
const orderUpdate = vi.fn();
const outboxCreate = vi.fn();

const $transaction = vi.fn(async (fn: (tx: unknown) => Promise<unknown>, _opts?: unknown) =>
  fn({
    webhookLog: { findUnique, create, update },
    order: { findUnique: orderFindUnique, findFirst: orderFindFirst, update: orderUpdate },
    outboxEvent: { create: outboxCreate },
  }),
);

vi.mock('@/lib/server/prisma', () => ({
  prisma: { $transaction },
}));

beforeEach(() => {
  vi.stubEnv('BICTORYS_API_URL', 'https://api.bictorys.test');
  vi.stubEnv('BICTORYS_API_KEY', 'test-api-key');
  vi.stubEnv('BICTORYS_WEBHOOK_SECRET', 'test-webhook-secret');
  vi.stubEnv('BICTORYS_WEBHOOK_REPLAY_WINDOW_MS', '60000');
  findUnique.mockReset();
  create.mockReset();
  update.mockReset();
  orderFindUnique.mockReset();
  orderFindFirst.mockReset();
  orderUpdate.mockReset();
  outboxCreate.mockReset();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('POST /api/webhooks/bictorys', () => {
  it('valid HMAC + first delivery returns 200 deduped:false (WH-01)', async () => {
    findUnique.mockResolvedValueOnce(null); // no existing WebhookLog row
    orderFindFirst.mockResolvedValueOnce(null); // unknown charge — onPaid drops
    const { POST } = await import('./route');
    const { req } = bictorysFixtureRequest({ status: 'succeeded' });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, deduped: false });
    expect(create).toHaveBeenCalled(); // WebhookLog row inserted
  });

  it('replay of same (externalId, eventType) returns deduped:true (WH-02)', async () => {
    findUnique.mockResolvedValueOnce({ id: 'wl1', processedAt: new Date() });
    const { POST } = await import('./route');
    const { req } = bictorysFixtureRequest({ status: 'succeeded' });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, deduped: true });
    expect(create).not.toHaveBeenCalled(); // no new row written
  });

  it('tampered body returns 401', async () => {
    const { rawBody, headers } = (await import('@/test-utils/bictorys-mock')).bictorysFixture({
      status: 'succeeded',
    });
    const tampered = Buffer.from(rawBody.toString('utf8').replace('succeeded', 'failed'));
    const { POST } = await import('./route');
    const { NextRequest } = await import('next/server');
    const req = new NextRequest('http://localhost/api/webhooks/bictorys', {
      method: 'POST',
      headers,
      body: tampered,
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('expired replay window (drift > 60s) returns 401', async () => {
    const { POST } = await import('./route');
    const { req } = bictorysFixtureRequest({
      status: 'succeeded',
      timestamp: Date.now() - 70_000, // 70s old
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('onPaid enqueues outbox event when order is found (WH-02 — outbox-not-closures)', async () => {
    findUnique.mockResolvedValueOnce(null);
    orderFindFirst.mockResolvedValueOnce({
      id: 'o1',
      userId: 'u1',
      customerEmail: 'a@b.com',
      amount: 1000,
      currency: 'XOF',
    });
    outboxCreate.mockResolvedValue({ id: 'ob1' });
    const { POST } = await import('./route');
    const { req } = bictorysFixtureRequest({ status: 'succeeded' });
    await POST(req);
    expect(outboxCreate).toHaveBeenCalled();
    // Assert at least one outbox row's kind starts with 'notification.' or 'email.'
    const kinds = outboxCreate.mock.calls.map(
      (c) => (c[0] as { data: { kind: string } }).data.kind,
    );
    expect(
      kinds.some(
        (k) => k === 'notification.payment_received' || k === 'email.payment_confirmation',
      ),
    ).toBe(true);
  });

  it('authenticates via direct x-bictorys-signature header and timing-safe comparison', async () => {
    findUnique.mockResolvedValueOnce(null);
    orderFindFirst.mockResolvedValueOnce(null);
    const { POST } = await import('./route');
    const { NextRequest } = await import('next/server');
    const crypto = await import('node:crypto');

    const bodyStr = JSON.stringify({
      id: 'charge_bictorys_direct_1',
      status: 'succeeded',
      amount: 5000,
      currency: 'XOF',
    });
    const hmac = crypto.default
      .createHmac('sha256', 'test-webhook-secret')
      .update(bodyStr)
      .digest('hex');

    const req = new NextRequest('http://localhost/api/webhooks/bictorys', {
      method: 'POST',
      headers: {
        'x-bictorys-signature': hmac,
        'content-type': 'application/json',
      },
      body: bodyStr,
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, deduped: false });
  });

  it('safely catches Prisma P2002 concurrent race condition returning 200 deduped:true', async () => {
    const { POST } = await import('./route');
    const { req } = bictorysFixtureRequest({ status: 'succeeded' });

    // Simulate concurrent replay race condition throwing P2002
    findUnique.mockResolvedValueOnce(null);
    create.mockRejectedValueOnce({
      code: 'P2002',
      message: 'Unique constraint failed on WebhookLog',
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, deduped: true });
  });

  it('reconciles order via payload.reference (merchant orderId) and updates status to PAID (Faille P-01)', async () => {
    findUnique.mockResolvedValueOnce(null); // WebhookLog not yet processed
    orderFindUnique.mockResolvedValueOnce({
      id: 'ord_local_cuid_123',
      status: 'PENDING',
      userId: 'u_buyer_1',
      customerEmail: 'client@abidjan.ci',
      amount: 15000,
      currency: 'XOF',
      metadata: null,
      organizationId: null,
    });
    orderUpdate.mockResolvedValueOnce({});
    outboxCreate.mockResolvedValue({ id: 'ob_1' });

    const { POST } = await import('./route');
    const { NextRequest } = await import('next/server');
    const crypto = await import('node:crypto');

    const bodyStr = JSON.stringify({
      id: 'bictorys_txn_777',
      reference: 'ord_local_cuid_123', // Référence marchande locale
      status: 'succeeded',
      payment_method: 'wave_money',
    });
    const hmac = crypto.default
      .createHmac('sha256', 'test-webhook-secret')
      .update(bodyStr)
      .digest('hex');

    const req = new NextRequest('http://localhost/api/webhooks/bictorys', {
      method: 'POST',
      headers: {
        'x-bictorys-signature': hmac,
        'content-type': 'application/json',
      },
      body: bodyStr,
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(orderFindUnique).toHaveBeenCalledWith({
      where: { id: 'ord_local_cuid_123' },
    });
    expect(orderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'ord_local_cuid_123' },
        data: expect.objectContaining({
          status: 'PAID',
          providerChargeId: 'bictorys_txn_777',
        }),
      }),
    );
  });

  it('throws error and returns 500 if order is not found yet for payload.reference to force PSP retry (P-01)', async () => {
    findUnique.mockResolvedValueOnce(null);
    orderFindUnique.mockResolvedValueOnce(null); // Order not yet inserted (latence réseau UI)
    orderFindFirst.mockResolvedValueOnce(null);

    const { POST } = await import('./route');
    const { NextRequest } = await import('next/server');
    const crypto = await import('node:crypto');

    const bodyStr = JSON.stringify({
      id: 'bictorys_txn_999',
      reference: 'ord_uncommitted_456',
      status: 'succeeded',
    });
    const hmac = crypto.default
      .createHmac('sha256', 'test-webhook-secret')
      .update(bodyStr)
      .digest('hex');

    const req = new NextRequest('http://localhost/api/webhooks/bictorys', {
      method: 'POST',
      headers: {
        'x-bictorys-signature': hmac,
        'content-type': 'application/json',
      },
      body: bodyStr,
    });

    const res = await POST(req);
    // Returns 500 so Bictorys / Wave retries after its backoff window
    expect(res.status).toBe(500);
    expect(orderUpdate).not.toHaveBeenCalled();
  });

  it('safely short-circuits without re-executing side effects if order is already PAID', async () => {
    findUnique.mockResolvedValueOnce(null);
    orderFindUnique.mockResolvedValueOnce({
      id: 'ord_already_paid',
      status: 'PAID', // Déjà payé !
    });

    const { POST } = await import('./route');
    const { NextRequest } = await import('next/server');
    const crypto = await import('node:crypto');

    const bodyStr = JSON.stringify({
      id: 'bictorys_txn_888',
      reference: 'ord_already_paid',
      status: 'succeeded',
    });
    const hmac = crypto.default
      .createHmac('sha256', 'test-webhook-secret')
      .update(bodyStr)
      .digest('hex');

    const req = new NextRequest('http://localhost/api/webhooks/bictorys', {
      method: 'POST',
      headers: {
        'x-bictorys-signature': hmac,
        'content-type': 'application/json',
      },
      body: bodyStr,
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(orderUpdate).not.toHaveBeenCalled();
    expect(outboxCreate).not.toHaveBeenCalled();
  });

  it('exports runtime=nodejs and dynamic=force-dynamic (WH-01)', async () => {
    const mod = (await import('./route')) as { runtime?: string; dynamic?: string };
    expect(mod.runtime).toBe('nodejs');
    expect(mod.dynamic).toBe('force-dynamic');
  });
});
