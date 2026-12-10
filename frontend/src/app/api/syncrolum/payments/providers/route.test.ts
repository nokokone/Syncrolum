import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();

vi.mock('../../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) =>
    NextResponse.json({ error: code, message: message ?? code }, { status }),
}));

function buildRequest(url: string): NextRequest {
  return new NextRequest(url, { method: 'GET' });
}

beforeEach(() => {
  vi.resetModules();
  mockRequireUserAndOrg.mockReset();
  mockRequireUserAndOrg.mockResolvedValue({
    user: { id: 'u1' },
    organizationId: 'org_1',
    role: 'OWNER',
  });
  // Clean env between tests — each test opts into what it needs.
  vi.unstubAllEnvs();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('GET /api/syncrolum/payments/providers', () => {
  it('returns 401 when auth gate rejects', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce(
      NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 }),
    );
    const { GET } = await import('./route');
    const res = await GET(buildRequest('http://localhost/api/syncrolum/payments/providers'));
    expect(res.status).toBe(401);
  });

  it('XOF → Saspay recommended + Bictorys + Stripe fallback, PayPal absent', async () => {
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_x');
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_x');
    vi.stubEnv('SASPAY_API_URL', 'https://api.saspay.me');
    vi.stubEnv('SASPAY_API_KEY', 'test');
    vi.stubEnv('SASPAY_WEBHOOK_SECRET', 'whsec_saspay');
    const { GET } = await import('./route');
    const res = await GET(
      buildRequest('http://localhost/api/syncrolum/payments/providers?currency=XOF'),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      currency: string;
      providers: Array<{
        id: string;
        recommended: boolean;
        configured: boolean;
        fallback: boolean;
      }>;
    };
    expect(body.currency).toBe('XOF');
    const ids = body.providers.map((p) => p.id);
    expect(ids[0]).toBe('saspay');
    expect(ids).toContain('bictorys');
    expect(ids).toContain('stripe');
    expect(ids).not.toContain('paypal'); // PayPal rejects XOF
    const saspay = body.providers.find((p) => p.id === 'saspay');
    expect(saspay?.recommended).toBe(true);
    expect(saspay?.configured).toBe(true);
    expect(saspay?.fallback).toBe(false);
    const stripe = body.providers.find((p) => p.id === 'stripe');
    expect(stripe?.recommended).toBe(false);
    expect(stripe?.fallback).toBe(true);
  });

  it('USD → Stripe recommended + PayPal fallback, Saspay/Bictorys absent', async () => {
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_x');
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_x');
    vi.stubEnv('PAYPAL_CLIENT_ID', 'AcClient');
    vi.stubEnv('PAYPAL_CLIENT_SECRET', 'secret');
    vi.stubEnv('PAYPAL_WEBHOOK_ID', 'WH-x');
    const { GET } = await import('./route');
    const res = await GET(
      buildRequest('http://localhost/api/syncrolum/payments/providers?currency=USD'),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      providers: Array<{ id: string; recommended: boolean; configured: boolean }>;
    };
    const ids = body.providers.map((p) => p.id);
    expect(ids).toEqual(['stripe', 'paypal']);
    expect(body.providers.find((p) => p.id === 'stripe')?.recommended).toBe(true);
    expect(body.providers.find((p) => p.id === 'paypal')?.recommended).toBe(false);
    expect(body.providers.every((p) => p.configured)).toBe(true);
  });

  it('EUR default when currency param missing → defaults to XOF', async () => {
    const { GET } = await import('./route');
    const res = await GET(buildRequest('http://localhost/api/syncrolum/payments/providers'));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { currency: string };
    expect(body.currency).toBe('XOF');
  });

  it('invalid currency param falls back to XOF', async () => {
    const { GET } = await import('./route');
    const res = await GET(
      buildRequest('http://localhost/api/syncrolum/payments/providers?currency=1234'),
    );
    const body = (await res.json()) as { currency: string };
    expect(body.currency).toBe('XOF');
  });

  it('HKD → PayPal recommended over Stripe', async () => {
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk');
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec');
    vi.stubEnv('PAYPAL_CLIENT_ID', 'Ac');
    vi.stubEnv('PAYPAL_CLIENT_SECRET', 's');
    vi.stubEnv('PAYPAL_WEBHOOK_ID', 'WH');
    const { GET } = await import('./route');
    const res = await GET(
      buildRequest('http://localhost/api/syncrolum/payments/providers?currency=HKD'),
    );
    const body = (await res.json()) as {
      providers: Array<{ id: string; recommended: boolean }>;
    };
    expect(body.providers[0]?.id).toBe('paypal');
    expect(body.providers.find((p) => p.id === 'paypal')?.recommended).toBe(true);
  });

  it('configured=false when env missing', async () => {
    // No env stubbed — all providers come back unconfigured.
    const { GET } = await import('./route');
    const res = await GET(
      buildRequest('http://localhost/api/syncrolum/payments/providers?currency=USD'),
    );
    const body = (await res.json()) as {
      providers: Array<{ id: string; configured: boolean }>;
    };
    expect(body.providers.every((p) => p.configured === false)).toBe(true);
  });

  it('exotic currency with zero supporting providers returns empty list', async () => {
    const { GET } = await import('./route');
    const res = await GET(
      buildRequest('http://localhost/api/syncrolum/payments/providers?currency=ABC'),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { providers: unknown[] };
    expect(body.providers).toEqual([]);
  });
});
