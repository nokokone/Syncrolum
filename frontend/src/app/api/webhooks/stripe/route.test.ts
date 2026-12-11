import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import crypto from 'node:crypto';

const mockWebhookLogCreate = vi.fn();
const mockAgencySubscriptionUpsert = vi.fn();
const mockAgencySubscriptionUpdateMany = vi.fn();
const mockAgencySubscriptionFindUnique = vi.fn();
const mockOrganizationUpdateMany = vi.fn();
const mockProcessOrderPaymentSuccess = vi.fn();
const mockProcessOrderPaymentFailure = vi.fn();

const $transaction = vi.fn(async (fn: (tx: unknown) => Promise<unknown>, _opts?: unknown) =>
  fn({
    webhookLog: { create: mockWebhookLogCreate },
    agencySubscription: {
      upsert: mockAgencySubscriptionUpsert,
      updateMany: mockAgencySubscriptionUpdateMany,
      findUnique: mockAgencySubscriptionFindUnique,
    },
    organization: { updateMany: mockOrganizationUpdateMany },
  }),
);

vi.mock('@/lib/server/prisma', () => ({
  prisma: { $transaction },
}));

vi.mock('@/lib/syncrolum/payments/orders', () => ({
  processOrderPaymentSuccess: (...args: unknown[]) => mockProcessOrderPaymentSuccess(...args),
  processOrderPaymentFailure: (...args: unknown[]) => mockProcessOrderPaymentFailure(...args),
}));

function signPayload(
  payloadStr: string,
  secret: string,
  timestamp = Math.floor(Date.now() / 1000),
) {
  const hmac = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${payloadStr}`, 'utf8')
    .digest('hex');
  return `t=${timestamp},v1=${hmac}`;
}

describe('POST /api/webhooks/stripe (Stripe Webhook Hardening & Idempotency P-01 / P-02)', () => {
  const originalEnv = process.env;
  const SECRET = 'whsec_test_secret_abc123';

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = {
      ...originalEnv,
      STRIPE_WEBHOOK_SECRET: SECRET,
      STRIPE_AGENCY_PRICE_STARTER: 'price_starter',
    };
  });

  it('rejects with 401 when stripe-signature header is missing', async () => {
    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/webhooks/stripe', {
      method: 'POST',
      body: JSON.stringify({ id: 'evt_1', type: 'invoice.paid' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    const data = await res.json();
    expect(data.error).toBe('Signature manquante');
  });

  it('rejects with 401 when signature is invalid or tampered', async () => {
    const { POST } = await import('./route');
    const bodyStr = JSON.stringify({ id: 'evt_1', type: 'invoice.paid' });
    const wrongSignature = signPayload(bodyStr, 'wrong_secret');

    const req = new NextRequest('http://localhost/api/webhooks/stripe', {
      method: 'POST',
      headers: { 'stripe-signature': wrongSignature },
      body: bodyStr,
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    const data = await res.json();
    expect(data.error).toBe('Signature invalide');
  });

  it('processes valid event and records WebhookLog row inside Serializable tx', async () => {
    const { POST } = await import('./route');
    const event = {
      id: 'evt_valid_100',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_100',
          metadata: { orderId: 'ord_syncrolum_42' },
        },
      },
    };
    const bodyStr = JSON.stringify(event);
    const signature = signPayload(bodyStr, SECRET);

    mockWebhookLogCreate.mockResolvedValueOnce({ id: 'wl_100' });
    mockProcessOrderPaymentSuccess.mockResolvedValueOnce(undefined);

    const req = new NextRequest('http://localhost/api/webhooks/stripe', {
      method: 'POST',
      headers: { 'stripe-signature': signature },
      body: bodyStr,
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(mockWebhookLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          provider: 'stripe',
          externalId: 'evt_valid_100',
          eventType: 'checkout.session.completed',
        }),
      }),
    );
    expect(mockProcessOrderPaymentSuccess).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        orderId: 'ord_syncrolum_42',
        gatewayRef: 'cs_100',
        paymentMethod: 'CARD',
      }),
    );
  });

  it('safely handles concurrent replay collision (Prisma P2002) returning 200 replay: true', async () => {
    const { POST } = await import('./route');
    const event = {
      id: 'evt_replay_200',
      type: 'invoice.paid',
      data: { object: {} },
    };
    const bodyStr = JSON.stringify(event);
    const signature = signPayload(bodyStr, SECRET);

    // Simulate Prisma unique constraint error on WebhookLog @@unique([externalId, eventType])
    mockWebhookLogCreate.mockRejectedValueOnce({
      code: 'P2002',
      message: 'Unique constraint failed on WebhookLog',
    });

    const req = new NextRequest('http://localhost/api/webhooks/stripe', {
      method: 'POST',
      headers: { 'stripe-signature': signature },
      body: bodyStr,
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.replay).toBe(true);
  });

  it('updates AgencySubscription status on customer.subscription.updated', async () => {
    const { POST } = await import('./route');
    const event = {
      id: 'evt_sub_upd_300',
      type: 'customer.subscription.updated',
      data: {
        object: {
          id: 'sub_stripe_300',
          customer: 'cus_300',
          status: 'active',
          current_period_end: Math.floor(Date.now() / 1000) + 30 * 86400,
          items: {
            data: [{ price: { id: 'price_starter' } }],
          },
          metadata: { organizationId: 'org_sub_300' },
        },
      },
    };
    const bodyStr = JSON.stringify(event);
    const signature = signPayload(bodyStr, SECRET);

    mockWebhookLogCreate.mockResolvedValueOnce({ id: 'wl_300' });
    mockAgencySubscriptionUpsert.mockResolvedValueOnce({});

    const req = new NextRequest('http://localhost/api/webhooks/stripe', {
      method: 'POST',
      headers: { 'stripe-signature': signature },
      body: bodyStr,
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(mockAgencySubscriptionUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId: 'org_sub_300' },
        create: expect.objectContaining({
          status: 'ACTIVE',
          plan: 'AGENCY_STARTER',
          stripeCustomerId: 'cus_300',
          stripeSubscriptionId: 'sub_stripe_300',
          // Quota dérivé de la matrice : Starter = jusqu'à 3 sous-comptes.
          subAccountQuota: 3,
        }),
      }),
    );
    // Le palier est appliqué à l'organisation dans la même transaction.
    expect(mockOrganizationUpdateMany).toHaveBeenCalledWith({
      where: { id: 'org_sub_300' },
      data: { plan: 'STARTER', billingStatus: 'ACTIVE' },
    });
  });

  it('applique Unlimited / Growth (héritage Starter inclus) sur un abonnement Growth', async () => {
    process.env.STRIPE_AGENCY_PRICE_GROWTH = 'price_growth';
    const { POST } = await import('./route');
    const event = {
      id: 'evt_sub_growth',
      type: 'customer.subscription.updated',
      data: {
        object: {
          id: 'sub_stripe_400',
          customer: 'cus_400',
          status: 'active',
          items: { data: [{ price: { id: 'price_growth' } }] },
          metadata: { organizationId: 'org_400' },
        },
      },
    };
    const bodyStr = JSON.stringify(event);
    mockWebhookLogCreate.mockResolvedValueOnce({ id: 'wl_400' });
    mockAgencySubscriptionUpsert.mockResolvedValueOnce({});

    const res = await POST(
      new NextRequest('http://localhost/api/webhooks/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': signPayload(bodyStr, SECRET) },
        body: bodyStr,
      }),
    );
    expect(res.status).toBe(200);
    expect(mockAgencySubscriptionUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({ plan: 'AGENCY_GROWTH', subAccountQuota: 999_999 }),
      }),
    );
    expect(mockOrganizationUpdateMany).toHaveBeenCalledWith({
      where: { id: 'org_400' },
      data: { plan: 'GROWTH', billingStatus: 'ACTIVE' },
    });
  });

  it('ramène l’organisation au socle Starter quand l’abonnement est résilié', async () => {
    process.env.STRIPE_AGENCY_PRICE_UNLIMITED = 'price_scale';
    const { POST } = await import('./route');
    const event = {
      id: 'evt_sub_deleted',
      type: 'customer.subscription.deleted',
      data: {
        object: {
          id: 'sub_stripe_500',
          customer: 'cus_500',
          status: 'canceled',
          items: { data: [{ price: { id: 'price_scale' } }] },
          metadata: { organizationId: 'org_500' },
        },
      },
    };
    const bodyStr = JSON.stringify(event);
    mockWebhookLogCreate.mockResolvedValueOnce({ id: 'wl_500' });
    mockAgencySubscriptionUpsert.mockResolvedValueOnce({});

    const res = await POST(
      new NextRequest('http://localhost/api/webhooks/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': signPayload(bodyStr, SECRET) },
        body: bodyStr,
      }),
    );
    expect(res.status).toBe(200);
    expect(mockOrganizationUpdateMany).toHaveBeenCalledWith({
      where: { id: 'org_500' },
      data: { plan: 'STARTER', billingStatus: 'CANCELLED' },
    });
  });

  it('ignore la résiliation d’un ancien abonnement quand un nouveau est en cours', async () => {
    process.env.STRIPE_AGENCY_PRICE_STARTER = 'price_starter';
    const { POST } = await import('./route');
    const event = {
      id: 'evt_old_sub_deleted',
      type: 'customer.subscription.deleted',
      data: {
        object: {
          id: 'sub_old',
          customer: 'cus_600',
          status: 'canceled',
          items: { data: [{ price: { id: 'price_starter' } }] },
          metadata: { organizationId: 'org_600' },
        },
      },
    };
    const bodyStr = JSON.stringify(event);
    mockWebhookLogCreate.mockResolvedValueOnce({ id: 'wl_600' });
    mockAgencySubscriptionFindUnique.mockResolvedValueOnce({
      stripeSubscriptionId: 'sub_new',
      status: 'ACTIVE',
    });

    const res = await POST(
      new NextRequest('http://localhost/api/webhooks/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': signPayload(bodyStr, SECRET) },
        body: bodyStr,
      }),
    );
    expect(res.status).toBe(200);
    expect(mockAgencySubscriptionUpsert).not.toHaveBeenCalled();
    expect(mockOrganizationUpdateMany).not.toHaveBeenCalled();
  });

  it('applique la résiliation quand elle concerne l’abonnement en cours', async () => {
    process.env.STRIPE_AGENCY_PRICE_STARTER = 'price_starter';
    const { POST } = await import('./route');
    const event = {
      id: 'evt_current_sub_deleted',
      type: 'customer.subscription.deleted',
      data: {
        object: {
          id: 'sub_current',
          customer: 'cus_700',
          status: 'canceled',
          items: { data: [{ price: { id: 'price_starter' } }] },
          metadata: { organizationId: 'org_700' },
        },
      },
    };
    const bodyStr = JSON.stringify(event);
    mockWebhookLogCreate.mockResolvedValueOnce({ id: 'wl_700' });
    mockAgencySubscriptionFindUnique.mockResolvedValueOnce({
      stripeSubscriptionId: 'sub_current',
      status: 'ACTIVE',
    });
    mockAgencySubscriptionUpsert.mockResolvedValueOnce({});

    const res = await POST(
      new NextRequest('http://localhost/api/webhooks/stripe', {
        method: 'POST',
        headers: { 'stripe-signature': signPayload(bodyStr, SECRET) },
        body: bodyStr,
      }),
    );
    expect(res.status).toBe(200);
    expect(mockOrganizationUpdateMany).toHaveBeenCalledWith({
      where: { id: 'org_700' },
      data: { plan: 'STARTER', billingStatus: 'CANCELLED' },
    });
  });
});
