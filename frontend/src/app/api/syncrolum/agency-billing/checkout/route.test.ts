import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockAgencySubFindUnique = vi.fn();
const mockUserFindUnique = vi.fn();
const mockCreateCheckoutSession = vi.fn();
const mockCreatePortalSession = vi.fn();

vi.mock('../../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) =>
    NextResponse.json({ error: code, message: message ?? code }, { status }),
}));

vi.mock('@/lib/syncrolum/billing/stripe-client', () => ({
  stripeConfigured: () => true,
  AGENCY_PLANS: [
    { slug: 'AGENCY_STARTER', priceEnvVar: 'STRIPE_AGENCY_PRICE_STARTER' },
    { slug: 'AGENCY_GROWTH', priceEnvVar: 'STRIPE_AGENCY_PRICE_GROWTH' },
    { slug: 'AGENCY_UNLIMITED', priceEnvVar: 'STRIPE_AGENCY_PRICE_UNLIMITED' },
  ],
  createCheckoutSession: (...args: unknown[]) => mockCreateCheckoutSession(...args),
  createPortalSession: (...args: unknown[]) => mockCreatePortalSession(...args),
  planFromPriceId: (priceId: string) =>
    [
      { slug: 'AGENCY_STARTER', priceEnvVar: 'STRIPE_AGENCY_PRICE_STARTER' },
      { slug: 'AGENCY_GROWTH', priceEnvVar: 'STRIPE_AGENCY_PRICE_GROWTH' },
      { slug: 'AGENCY_UNLIMITED', priceEnvVar: 'STRIPE_AGENCY_PRICE_UNLIMITED' },
    ].find((p) => process.env[p.priceEnvVar] === priceId) ?? null,
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    agencySubscription: {
      findUnique: (...args: unknown[]) => mockAgencySubFindUnique(...args),
    },
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
    },
  },
}));

describe('POST /api/syncrolum/agency-billing/checkout (P-04 Unicité des abonnements Stripe)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = {
      ...originalEnv,
      STRIPE_SECRET_KEY: 'sk_test_123',
      STRIPE_AGENCY_PRICE_STARTER: 'price_starter_123',
      STRIPE_AGENCY_PRICE_GROWTH: 'price_growth_456',
      NEXT_PUBLIC_APP_URL: 'https://app.syncrolum.com',
    };

    mockRequireUserAndOrg.mockResolvedValue({
      userId: 'user_leader_1',
      organizationId: 'org_leader_agency',
    });

    mockUserFindUnique.mockResolvedValue({
      email: 'leader@syncrolum.com',
    });
  });

  it('redirection vers le Portail Client Stripe si un abonnement actif existe déjà (évite le double abonnement)', async () => {
    const { POST } = await import('./route');

    // Given : L'agence a déjà un abonnement Stripe actif
    mockAgencySubFindUnique.mockResolvedValue({
      id: 'sub_rec_1',
      organizationId: 'org_leader_agency',
      stripeCustomerId: 'cus_stripe_leader_1',
      stripeSubscriptionId: 'sub_stripe_act_123',
      status: 'ACTIVE',
      plan: 'AGENCY_STARTER',
    });

    mockCreatePortalSession.mockResolvedValue({
      ok: true,
      url: 'https://billing.stripe.com/p/session/portal_xyz123',
    });

    // When : L'utilisateur clique sur "Changer de plan" pour passer à GROWTH
    const req = new NextRequest('https://app.syncrolum.com/api/syncrolum/agency-billing/checkout', {
      method: 'POST',
      body: JSON.stringify({ plan: 'AGENCY_GROWTH' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await POST(req);
    const data = await res.json();

    // Then : On le redirige vers le portail Stripe, AUCUNE nouvelle session checkout n'est créée
    expect(res.status).toBe(200);
    expect(data.url).toBe('https://billing.stripe.com/p/session/portal_xyz123');
    expect(mockCreatePortalSession).toHaveBeenCalledWith({
      customerId: 'cus_stripe_leader_1',
      returnUrl: 'https://app.syncrolum.com/app/agency-billing',
    });
    expect(mockCreateCheckoutSession).not.toHaveBeenCalled();
  });

  it('crée une session Checkout normale si le client est nouveau (aucun abonnement existant)', async () => {
    const { POST } = await import('./route');

    mockAgencySubFindUnique.mockResolvedValue(null);
    mockCreateCheckoutSession.mockResolvedValue({
      ok: true,
      id: 'cs_test_new',
      url: 'https://checkout.stripe.com/c/pay/cs_test_new',
    });

    const req = new NextRequest('https://app.syncrolum.com/api/syncrolum/agency-billing/checkout', {
      method: 'POST',
      body: JSON.stringify({ plan: 'AGENCY_STARTER' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.url).toBe('https://checkout.stripe.com/c/pay/cs_test_new');
    expect(mockCreateCheckoutSession).toHaveBeenCalledWith(
      expect.objectContaining({
        priceId: 'price_starter_123',
        organizationId: 'org_leader_agency',
        customerId: null,
        customerEmail: 'leader@syncrolum.com',
        trialDays: 14,
      }),
    );
    expect(mockCreatePortalSession).not.toHaveBeenCalled();
  });

  it('crée une session Checkout si un ancien abonnement est CANCELLED (réabonnement)', async () => {
    const { POST } = await import('./route');

    mockAgencySubFindUnique.mockResolvedValue({
      id: 'sub_old',
      organizationId: 'org_leader_agency',
      stripeCustomerId: 'cus_existing_cancelled',
      stripeSubscriptionId: 'sub_old_cancelled',
      status: 'CANCELLED',
      plan: 'AGENCY_STARTER',
    });

    mockCreateCheckoutSession.mockResolvedValue({
      ok: true,
      id: 'cs_test_reactivation',
      url: 'https://checkout.stripe.com/c/pay/cs_test_reactivation',
    });

    const req = new NextRequest('https://app.syncrolum.com/api/syncrolum/agency-billing/checkout', {
      method: 'POST',
      body: JSON.stringify({ plan: 'AGENCY_GROWTH' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.url).toBe('https://checkout.stripe.com/c/pay/cs_test_reactivation');
    expect(mockCreateCheckoutSession).toHaveBeenCalledWith(
      expect.objectContaining({
        priceId: 'price_growth_456',
        customerId: 'cus_existing_cancelled',
        trialDays: 0, // Pas de nouvel essai gratuit pour un réabonnement
      }),
    );
    expect(mockCreatePortalSession).not.toHaveBeenCalled();
  });

  it('accepte directement un priceId configuré dans le body', async () => {
    const { POST } = await import('./route');

    mockAgencySubFindUnique.mockResolvedValue(null);
    mockCreateCheckoutSession.mockResolvedValue({
      ok: true,
      id: 'cs_price_direct',
      url: 'https://checkout.stripe.com/c/pay/cs_price_direct',
    });

    const req = new NextRequest('https://app.syncrolum.com/api/syncrolum/agency-billing/checkout', {
      method: 'POST',
      body: JSON.stringify({ priceId: 'price_growth_456' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.url).toBe('https://checkout.stripe.com/c/pay/cs_price_direct');
    expect(mockCreateCheckoutSession).toHaveBeenCalledWith(
      expect.objectContaining({
        priceId: 'price_growth_456',
      }),
    );
  });

  it('refuse un priceId inconnu venu du navigateur', async () => {
    const { POST } = await import('./route');
    mockAgencySubFindUnique.mockResolvedValue(null);

    const res = await POST(
      new NextRequest('https://app.syncrolum.com/api/syncrolum/agency-billing/checkout', {
        method: 'POST',
        body: JSON.stringify({ priceId: 'price_custom_999' }),
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('UNKNOWN_PRICE');
    expect(mockCreateCheckoutSession).not.toHaveBeenCalled();
  });

  it.each(['TRIALING', 'PAST_DUE', 'UNPAID'])(
    'redirige aussi vers le Portail Client si l’abonnement est en %s (pas de second abonnement)',
    async (status) => {
      const { POST } = await import('./route');
      mockAgencySubFindUnique.mockResolvedValue({
        id: 'sub_rec_2',
        organizationId: 'org_leader_agency',
        stripeCustomerId: 'cus_stripe_leader_2',
        stripeSubscriptionId: 'sub_stripe_trial_456',
        status,
        plan: 'AGENCY_STARTER',
      });
      mockCreatePortalSession.mockResolvedValue({
        ok: true,
        url: 'https://billing.stripe.com/p/session/portal_trial',
      });

      const res = await POST(
        new NextRequest('https://app.syncrolum.com/api/syncrolum/agency-billing/checkout', {
          method: 'POST',
          body: JSON.stringify({ plan: 'AGENCY_GROWTH' }),
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      expect(res.status).toBe(200);
      expect((await res.json()).url).toBe('https://billing.stripe.com/p/session/portal_trial');
      expect(mockCreateCheckoutSession).not.toHaveBeenCalled();
    },
  );
});
