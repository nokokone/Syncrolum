import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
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
vi.mock('@/lib/syncrolum/payments/orders', () => ({
  processOrderPaymentSuccess: (...a: unknown[]) => processOrderPaymentSuccess(...a),
  processOrderPaymentFailure: (...a: unknown[]) => processOrderPaymentFailure(...a),
}));

const SIG_HEADERS = {
  'paypal-transmission-id': 'tx-id-1',
  'paypal-transmission-time': '2026-12-10T12:34:56Z',
  'paypal-transmission-sig': 'sig-b64-xxx',
  'paypal-cert-url': 'https://api.paypal.com/v1/notifications/certs/CERT-ID',
  'paypal-auth-algo': 'SHA256withRSA',
  'content-type': 'application/json',
};

/**
 * Mock the fetch-driven RSA verification. The adapter calls OAuth then
 * POST /v1/notifications/verify-webhook-signature. We feed back
 * verification_status=SUCCESS for happy paths.
 */
function mockFetchHappyPath(fetchMock: ReturnType<typeof vi.fn>): void {
  fetchMock.mockImplementation(async (url: string) => {
    if (url.endsWith('/v1/oauth2/token')) {
      return new Response(
        JSON.stringify({ access_token: 'tok', expires_in: 3600, token_type: 'Bearer' }),
        { status: 200 },
      );
    }
    if (url.endsWith('/v1/notifications/verify-webhook-signature')) {
      return new Response(JSON.stringify({ verification_status: 'SUCCESS' }), { status: 200 });
    }
    return new Response('{}', { status: 200 });
  });
}

function mockFetchVerifyFailure(fetchMock: ReturnType<typeof vi.fn>): void {
  fetchMock.mockImplementation(async (url: string) => {
    if (url.endsWith('/v1/oauth2/token')) {
      return new Response(
        JSON.stringify({ access_token: 'tok', expires_in: 3600, token_type: 'Bearer' }),
        { status: 200 },
      );
    }
    if (url.endsWith('/v1/notifications/verify-webhook-signature')) {
      return new Response(JSON.stringify({ verification_status: 'FAILURE' }), { status: 200 });
    }
    return new Response('{}', { status: 200 });
  });
}

function buildRequest(payload: Record<string, unknown>): NextRequest {
  return new NextRequest('http://localhost/api/webhooks/paypal', {
    method: 'POST',
    headers: SIG_HEADERS,
    body: JSON.stringify(payload),
  });
}

function captureCompletedEvent(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'WH-EVT-PAID-1',
    event_type: 'PAYMENT.CAPTURE.COMPLETED',
    resource: {
      id: 'CAP-123ABC',
      custom_id: 'order_abc_123',
      status: 'COMPLETED',
      ...overrides,
    },
  };
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv('PAYPAL_CLIENT_ID', 'AcTestClient');
  vi.stubEnv('PAYPAL_CLIENT_SECRET', 'ECTestSecret');
  vi.stubEnv('PAYPAL_WEBHOOK_ID', 'WH-TEST-ID-999');
  vi.stubEnv('PAYPAL_MODE', 'sandbox');
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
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
  // Reset the lazy singleton so env edits take effect.
  const mod = await import('@/lib/server/webhook/paypal');
  mod.__resetPaypalWebhookProvider();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('POST /api/webhooks/paypal', () => {
  it('valid RSA verify + onPaid updates order, swaps order→capture id, fires outbox, credits affiliate', async () => {
    mockFetchHappyPath(fetchMock);
    webhookFindUnique.mockResolvedValueOnce(null);
    orderFindUnique.mockResolvedValueOnce({
      id: 'order_abc_123',
      userId: 'u1',
      customerEmail: 'a@b.test',
      amount: 2500,
      currency: 'USD',
      status: 'PENDING',
      providerChargeId: '3ABC456DEF789', // old PayPal Order id
      metadata: null,
      organizationId: null,
    });
    outboxCreate.mockResolvedValue({ id: 'ob1' });
    const { POST } = await import('./route');
    const res = await POST(buildRequest(captureCompletedEvent()));
    expect(res.status).toBe(200);
    expect(orderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'order_abc_123' },
        data: expect.objectContaining({
          status: 'PAID',
          providerChargeId: 'CAP-123ABC', // swapped to capture id
          paymentMethod: 'PAYPAL',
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

  it('processOrderPaymentSuccess called when organizationId set', async () => {
    mockFetchHappyPath(fetchMock);
    webhookFindUnique.mockResolvedValueOnce(null);
    orderFindUnique.mockResolvedValueOnce({
      id: 'order_abc_123',
      amount: 2500,
      currency: 'USD',
      status: 'PENDING',
      organizationId: 'org_42',
      providerChargeId: '3ABC456DEF789',
      metadata: null,
    });
    const { POST } = await import('./route');
    const res = await POST(buildRequest(captureCompletedEvent()));
    expect(res.status).toBe(200);
    expect(processOrderPaymentSuccess).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        orderId: 'order_abc_123',
        gatewayRef: 'CAP-123ABC',
        paymentMethod: 'PAYPAL',
      }),
    );
  });

  it('onPaid skips side-effects when order.status === PAID', async () => {
    mockFetchHappyPath(fetchMock);
    webhookFindUnique.mockResolvedValueOnce(null);
    orderFindUnique.mockResolvedValueOnce({
      id: 'order_abc_123',
      amount: 2500,
      currency: 'USD',
      status: 'PAID',
      metadata: null,
      organizationId: null,
    });
    const { POST } = await import('./route');
    const res = await POST(buildRequest(captureCompletedEvent()));
    expect(res.status).toBe(200);
    expect(orderUpdate).not.toHaveBeenCalled();
    expect(outboxCreate).not.toHaveBeenCalled();
    expect(creditAffiliateOnPaid).not.toHaveBeenCalled();
  });

  it('replay of same (externalId, eventType) returns deduped:true', async () => {
    mockFetchHappyPath(fetchMock);
    webhookFindUnique.mockResolvedValueOnce({ id: 'wl1', processedAt: new Date() });
    const { POST } = await import('./route');
    const res = await POST(buildRequest(captureCompletedEvent()));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, deduped: true });
    expect(webhookCreate).not.toHaveBeenCalled();
    expect(orderUpdate).not.toHaveBeenCalled();
  });

  it('RSA verify FAILURE returns 401 and never touches the DB', async () => {
    mockFetchVerifyFailure(fetchMock);
    const { POST } = await import('./route');
    const res = await POST(buildRequest(captureCompletedEvent()));
    expect(res.status).toBe(401);
    expect($transaction).not.toHaveBeenCalled();
    expect(webhookCreate).not.toHaveBeenCalled();
    expect(orderUpdate).not.toHaveBeenCalled();
  });

  it('missing signature headers returns 401 before any PayPal API call', async () => {
    mockFetchHappyPath(fetchMock);
    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/webhooks/paypal', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(captureCompletedEvent()),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
    // No fetch calls — pre-flight header check is strict (short-circuit).
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('cert_url not on paypal.com returns 401 and never calls PayPal API', async () => {
    mockFetchHappyPath(fetchMock);
    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/webhooks/paypal', {
      method: 'POST',
      headers: {
        ...SIG_HEADERS,
        'paypal-cert-url': 'https://attacker.example.com/cert',
      },
      body: JSON.stringify(captureCompletedEvent()),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('onRefunded on PAYMENT.CAPTURE.REFUNDED updates order to REFUNDED + cancels affiliate', async () => {
    mockFetchHappyPath(fetchMock);
    webhookFindUnique.mockResolvedValueOnce(null);
    // Refund events don't echo custom_id — only related_ids.order_id.
    orderFindUnique.mockResolvedValueOnce(null);
    orderFindFirst.mockImplementation(
      async ({ where }: { where: { providerChargeId: string } }) => {
        if (where.providerChargeId === 'CAP-123ABC') {
          return {
            id: 'order_abc_123',
            status: 'PAID',
            amount: 2500,
            currency: 'USD',
            metadata: null,
          };
        }
        return null;
      },
    );
    const refundEvent = {
      id: 'WH-EVT-REFUND-1',
      event_type: 'PAYMENT.CAPTURE.REFUNDED',
      resource: {
        id: 'REF-88',
        status: 'COMPLETED',
        supplementary_data: {
          related_ids: { order_id: '3ABC456DEF789', capture_id: 'CAP-123ABC' },
        },
      },
    };
    const { POST } = await import('./route');
    const res = await POST(buildRequest(refundEvent));
    expect(res.status).toBe(200);
    expect(orderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'order_abc_123' },
        data: { status: 'REFUNDED' },
      }),
    );
    expect(cancelAffiliateOnRefund).toHaveBeenCalled();
  });

  it('onFailed on PAYMENT.CAPTURE.DENIED updates order + processOrderPaymentFailure', async () => {
    mockFetchHappyPath(fetchMock);
    webhookFindUnique.mockResolvedValueOnce(null);
    orderFindUnique.mockResolvedValueOnce({
      id: 'order_abc_123',
      status: 'PENDING',
      amount: 2500,
      currency: 'USD',
      organizationId: 'org_1',
      metadata: null,
    });
    const failedEvent = {
      id: 'WH-EVT-FAIL-1',
      event_type: 'PAYMENT.CAPTURE.DENIED',
      summary: 'A capture was denied',
      resource: {
        id: 'CAP-DENIED-77',
        custom_id: 'order_abc_123',
        status: 'DECLINED',
        status_details: { reason: 'INSUFFICIENT_FUNDS' },
      },
    };
    const { POST } = await import('./route');
    const res = await POST(buildRequest(failedEvent));
    expect(res.status).toBe(200);
    expect(orderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'order_abc_123' },
        data: { status: 'FAILED' },
      }),
    );
    expect(processOrderPaymentFailure).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        orderId: 'order_abc_123',
        gatewayRef: 'CAP-DENIED-77',
        errorMessage: 'INSUFFICIENT_FUNDS',
      }),
    );
  });

  it('other event types (e.g. PAYMENT.AUTHORIZATION.CREATED) ack 200 without touching orders', async () => {
    mockFetchHappyPath(fetchMock);
    webhookFindUnique.mockResolvedValueOnce(null);
    const otherEvent = {
      id: 'WH-EVT-OTHER-1',
      event_type: 'PAYMENT.AUTHORIZATION.CREATED',
      resource: { id: 'AUTH-1' },
    };
    const { POST } = await import('./route');
    const res = await POST(buildRequest(otherEvent));
    expect(res.status).toBe(200);
    expect(orderUpdate).not.toHaveBeenCalled();
  });

  it('unknown order + merchantReference throws → 500 (PayPal retry)', async () => {
    mockFetchHappyPath(fetchMock);
    webhookFindUnique.mockResolvedValueOnce(null);
    orderFindUnique.mockResolvedValueOnce(null);
    orderFindFirst.mockResolvedValue(null);
    const { POST } = await import('./route');
    const res = await POST(buildRequest(captureCompletedEvent()));
    expect(res.status).toBe(500);
    expect(orderUpdate).not.toHaveBeenCalled();
  });
});
