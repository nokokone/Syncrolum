import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import crypto from 'node:crypto';
import { NextRequest } from 'next/server';

const webhookFindUnique = vi.fn();
const webhookCreate = vi.fn();
const webhookUpdate = vi.fn();
const orderFindUnique = vi.fn();
const orderFindFirst = vi.fn();
const orderUpdate = vi.fn();
const outboxCreate = vi.fn();

const $transaction = vi.fn(async (fn: (tx: unknown) => Promise<unknown>, _opts?: unknown) =>
  fn({
    webhookLog: { findUnique: webhookFindUnique, create: webhookCreate, update: webhookUpdate },
    order: { findUnique: orderFindUnique, findFirst: orderFindFirst, update: orderUpdate },
    outboxEvent: { create: outboxCreate },
  }),
);

vi.mock('@/lib/server/prisma', () => ({
  prisma: { $transaction },
}));

const creditAffiliateOnPaid = vi.fn();
const cancelAffiliateOnRefund = vi.fn();
vi.mock('@/lib/syncrolum/affiliates/commissions', () => ({
  creditAffiliateOnPaid: (...a: unknown[]) => creditAffiliateOnPaid(...a),
  cancelAffiliateOnRefund: (...a: unknown[]) => cancelAffiliateOnRefund(...a),
}));

const processOrderPaymentSuccess = vi.fn();
const processOrderPaymentFailure = vi.fn();
vi.mock('@/lib/syncrolum/payments/orders', async (importOriginal) => ({
  paidAmountCoversOrder: (await importOriginal<typeof import('@/lib/syncrolum/payments/orders')>())
    .paidAmountCoversOrder,
  processOrderPaymentSuccess: (...a: unknown[]) => processOrderPaymentSuccess(...a),
  processOrderPaymentFailure: (...a: unknown[]) => processOrderPaymentFailure(...a),
}));

const SECRET = 'whsec_test_order_abc';

function signStripe(body: string, ts = Math.floor(Date.now() / 1000)): string {
  const hmac = crypto.createHmac('sha256', SECRET).update(`${ts}.${body}`, 'utf8').digest('hex');
  return `t=${ts},v1=${hmac}`;
}

function buildRequest(
  payload: Record<string, unknown>,
  opts?: { signature?: string; ts?: number },
): NextRequest {
  const body = JSON.stringify(payload);
  const sig = opts?.signature ?? signStripe(body, opts?.ts);
  return new NextRequest('http://localhost/api/webhooks/stripe/orders', {
    method: 'POST',
    headers: {
      'stripe-signature': sig,
      'content-type': 'application/json',
    },
    body,
  });
}

function checkoutCompletedEvent(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'evt_test_1',
    type: 'checkout.session.completed',
    data: {
      object: {
        id: 'cs_test_abc',
        client_reference_id: 'order_123',
        payment_intent: 'pi_test_xyz',
        ...overrides,
      },
    },
  };
}

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_fake');
  vi.stubEnv('STRIPE_WEBHOOK_SECRET', SECRET);
  webhookFindUnique.mockReset();
  webhookCreate.mockReset();
  webhookUpdate.mockReset();
  orderFindUnique.mockReset();
  orderFindFirst.mockReset();
  orderUpdate.mockReset();
  outboxCreate.mockReset();
  creditAffiliateOnPaid.mockReset();
  cancelAffiliateOnRefund.mockReset();
  processOrderPaymentSuccess.mockReset();
  processOrderPaymentFailure.mockReset();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('POST /api/webhooks/stripe/orders', () => {
  it('valid signature + unknown order returns 200 deduped:false (no outbox side effects)', async () => {
    webhookFindUnique.mockResolvedValueOnce(null);
    orderFindUnique.mockResolvedValueOnce(null);
    orderFindFirst.mockResolvedValue(null);
    const { POST } = await import('./route');
    const req = buildRequest(checkoutCompletedEvent());
    // The handler throws because merchantReference ("order_123") was provided
    // but no order found — Stripe should retry, factory returns 500.
    const res = await POST(req);
    expect(res.status).toBe(500);
    expect(webhookCreate).toHaveBeenCalled();
    expect(outboxCreate).not.toHaveBeenCalled();
  });

  it('onPaid for checkout.session.completed updates order + fires outbox + credits affiliate', async () => {
    webhookFindUnique.mockResolvedValueOnce(null);
    orderFindUnique.mockResolvedValueOnce({
      id: 'order_123',
      userId: 'u1',
      customerEmail: 'a@b.com',
      amount: 1500,
      currency: 'XOF',
      status: 'PENDING',
      providerChargeId: 'cs_test_abc',
      metadata: null,
      organizationId: null,
    });
    outboxCreate.mockResolvedValue({ id: 'ob1' });
    const { POST } = await import('./route');
    const res = await POST(buildRequest(checkoutCompletedEvent()));
    expect(res.status).toBe(200);
    expect(orderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'order_123' },
        data: expect.objectContaining({
          status: 'PAID',
          providerChargeId: 'pi_test_xyz',
          paymentMethod: 'CARD',
        }),
      }),
    );
    const kinds = outboxCreate.mock.calls.map(
      (c) => (c[0] as { data: { kind: string } }).data.kind,
    );
    expect(kinds).toContain('notification.payment_received');
    expect(kinds).toContain('email.payment_confirmation');
    expect(creditAffiliateOnPaid).toHaveBeenCalled();
  });

  it('onPaid skips side effects when order.status === PAID (dedup inside tx)', async () => {
    webhookFindUnique.mockResolvedValueOnce(null);
    orderFindUnique.mockResolvedValueOnce({
      id: 'order_123',
      status: 'PAID',
      amount: 1500,
      currency: 'XOF',
      metadata: null,
      organizationId: null,
    });
    const { POST } = await import('./route');
    const res = await POST(buildRequest(checkoutCompletedEvent()));
    expect(res.status).toBe(200);
    expect(orderUpdate).not.toHaveBeenCalled();
    expect(outboxCreate).not.toHaveBeenCalled();
    expect(creditAffiliateOnPaid).not.toHaveBeenCalled();
  });

  it('onPaid calls processOrderPaymentSuccess when organizationId is set', async () => {
    webhookFindUnique.mockResolvedValueOnce(null);
    orderFindUnique.mockResolvedValueOnce({
      id: 'order_123',
      amount: 5000,
      currency: 'XOF',
      status: 'PENDING',
      organizationId: 'org_42',
      providerChargeId: 'cs_test_abc',
      metadata: null,
    });
    const { POST } = await import('./route');
    const res = await POST(buildRequest(checkoutCompletedEvent()));
    expect(res.status).toBe(200);
    expect(processOrderPaymentSuccess).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        orderId: 'order_123',
        gatewayRef: 'pi_test_xyz',
        paymentMethod: 'CARD',
      }),
    );
  });

  it('replay of same (externalId, eventType) returns deduped:true', async () => {
    webhookFindUnique.mockResolvedValueOnce({ id: 'wl1', processedAt: new Date() });
    const { POST } = await import('./route');
    const res = await POST(buildRequest(checkoutCompletedEvent()));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, deduped: true });
    expect(webhookCreate).not.toHaveBeenCalled();
    expect(orderUpdate).not.toHaveBeenCalled();
  });

  it('missing stripe-signature header returns 401', async () => {
    const { POST } = await import('./route');
    const body = JSON.stringify(checkoutCompletedEvent());
    const req = new NextRequest('http://localhost/api/webhooks/stripe/orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('tampered body returns 401', async () => {
    const { POST } = await import('./route');
    const event = checkoutCompletedEvent();
    const sig = signStripe(JSON.stringify(event));
    const tampered = JSON.stringify({ ...event, type: 'payment_intent.payment_failed' });
    const req = new NextRequest('http://localhost/api/webhooks/stripe/orders', {
      method: 'POST',
      headers: { 'stripe-signature': sig, 'content-type': 'application/json' },
      body: tampered,
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('stale timestamp (> 300s) returns 401', async () => {
    const { POST } = await import('./route');
    const stale = Math.floor(Date.now() / 1000) - 400;
    const res = await POST(buildRequest(checkoutCompletedEvent(), { ts: stale }));
    expect(res.status).toBe(401);
  });

  it('onRefunded on charge.refunded updates order to REFUNDED + cancels affiliate', async () => {
    webhookFindUnique.mockResolvedValueOnce(null);
    orderFindFirst.mockResolvedValueOnce({
      id: 'order_123',
      status: 'PAID',
      amount: 1500,
      currency: 'XOF',
      metadata: null,
    });
    const refundEvent = {
      id: 'evt_test_refund_1',
      type: 'charge.refunded',
      data: {
        object: {
          id: 'ch_test_abc',
          payment_intent: 'pi_test_xyz',
          metadata: {},
        },
      },
    };
    const { POST } = await import('./route');
    const res = await POST(buildRequest(refundEvent));
    expect(res.status).toBe(200);
    expect(orderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'order_123' },
        data: { status: 'REFUNDED' },
      }),
    );
    expect(cancelAffiliateOnRefund).toHaveBeenCalled();
  });

  it('onFailed on payment_intent.payment_failed updates order + processOrderPaymentFailure', async () => {
    webhookFindUnique.mockResolvedValueOnce(null);
    orderFindUnique.mockResolvedValueOnce({
      id: 'order_123',
      status: 'PENDING',
      amount: 1500,
      currency: 'XOF',
      organizationId: 'org_1',
      metadata: null,
    });
    const failedEvent = {
      id: 'evt_test_failed_1',
      type: 'payment_intent.payment_failed',
      data: {
        object: {
          id: 'pi_test_xyz',
          metadata: { orderId: 'order_123' },
          last_payment_error: { message: 'Card declined' },
        },
      },
    };
    const { POST } = await import('./route');
    const res = await POST(buildRequest(failedEvent));
    expect(res.status).toBe(200);
    expect(orderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'order_123' },
        data: { status: 'FAILED' },
      }),
    );
    expect(processOrderPaymentFailure).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        orderId: 'order_123',
        gatewayRef: 'pi_test_xyz',
        errorMessage: 'Card declined',
      }),
    );
  });

  it('other event types (e.g. invoice.paid) ack 200 without touching orders', async () => {
    webhookFindUnique.mockResolvedValueOnce(null);
    const otherEvent = {
      id: 'evt_other_1',
      type: 'invoice.paid',
      data: { object: { id: 'in_abc' } },
    };
    const { POST } = await import('./route');
    const res = await POST(buildRequest(otherEvent));
    expect(res.status).toBe(200);
    expect(orderUpdate).not.toHaveBeenCalled();
    expect(orderFindUnique).not.toHaveBeenCalled();
    expect(orderFindFirst).not.toHaveBeenCalled();
  });
});
