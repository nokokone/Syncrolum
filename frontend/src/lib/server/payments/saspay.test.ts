// V5.5 Saspay adapter — unit tests.
//
// Covers: amount serialization, event classification, webhook HMAC verify
// (happy path + 5 negative cases), charge softpay happy path, charge
// flow=checkout happy path. The `fetch` global is mocked per test so no
// network calls leave the process.
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import crypto from 'node:crypto';
import { createSaspayProvider, __test } from './saspay';

import type { SaspayEnv } from './saspay';

const BASE_ENV: SaspayEnv = {
  SASPAY_API_URL: 'https://sandbox-api.saspay.me/api/v1',
  SASPAY_API_KEY: 'sk_test_fake_key_for_tests',
  SASPAY_WEBHOOK_SECRET: 'whsec_test_very_secret',
  SASPAY_DEFAULT_COUNTRY: 'BJ',
  SASPAY_DEFAULT_NETWORK: 'mtn_bj',
};

function freshProvider(overrides: Partial<SaspayEnv> = {}) {
  return createSaspayProvider({ ...BASE_ENV, ...overrides });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

// ───────────────────────────────────────────────────────────────────────
describe('amountIntegerToDecimalString', () => {
  const fn = __test.amountIntegerToDecimalString;

  it('XOF: integer stays whole-unit with .00 suffix', () => {
    expect(fn(2500, 'XOF')).toBe('2500.00');
    expect(fn(0, 'XOF')).toBe('0.00');
    expect(fn(1, 'XOF')).toBe('1.00');
  });

  it('XAF/NGN/GNF are also zero-decimal', () => {
    expect(fn(1000, 'XAF')).toBe('1000.00');
    expect(fn(50000, 'NGN')).toBe('50000.00');
    expect(fn(12345, 'GNF')).toBe('12345.00');
  });

  it('USD: amount is cents → divides by 100 with 2-decimal pad', () => {
    expect(fn(100, 'USD')).toBe('1.00');
    expect(fn(199, 'USD')).toBe('1.99');
    expect(fn(50, 'USD')).toBe('0.50');
    expect(fn(5, 'USD')).toBe('0.05');
  });

  it('EUR: same cents convention as USD', () => {
    expect(fn(2599, 'EUR')).toBe('25.99');
  });

  it('refuses non-integer or negative amounts', () => {
    expect(() => fn(2.5, 'XOF')).toThrow(/non-negative integer/);
    expect(() => fn(-100, 'USD')).toThrow(/non-negative integer/);
  });
});

// ───────────────────────────────────────────────────────────────────────
describe('classifyEventKind', () => {
  const fn = __test.classifyEventKind;

  it('transaction.success → paid', () => {
    expect(fn({ event: 'transaction.success' })).toBe('paid');
  });
  it('transaction.failed / cancelled → failed', () => {
    expect(fn({ event: 'transaction.failed' })).toBe('failed');
    expect(fn({ event: 'transaction.cancelled' })).toBe('failed');
  });
  it('transaction.refunded → refunded (classified by adapter)', () => {
    expect(fn({ event: 'transaction.refunded' })).toBe('refunded');
  });
  it('settlement + wallet_transfer events → other (not wired yet)', () => {
    expect(fn({ event: 'settlement.success' })).toBe('other');
    expect(fn({ event: 'wallet_transfer.completed' })).toBe('other');
  });
  it('flat shape with status falls back to status classification', () => {
    expect(fn({ status: 'SUCCESS' })).toBe('paid');
    expect(fn({ status: 'FAILED' })).toBe('failed');
    expect(fn({ status: 'PENDING' })).toBe('other');
  });
});

// ───────────────────────────────────────────────────────────────────────
describe('verifySignature', () => {
  const provider = freshProvider();

  function signedRequest(body: string, secret: string, timestampSeconds: number) {
    const sig = crypto
      .createHmac('sha256', secret)
      .update(`${timestampSeconds}.${body}`)
      .digest('hex');
    return {
      raw: Buffer.from(body, 'utf8'),
      headers: {
        'x-webhook-signature': sig,
        'x-webhook-timestamp': String(timestampSeconds),
      },
    };
  }

  beforeEach(() => {
    // Freeze Date.now in test so timestamps are predictable.
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-09T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('accepts a correctly-signed recent payload', () => {
    const now = Math.floor(Date.now() / 1000);
    const { raw, headers } = signedRequest(
      '{"event":"transaction.success","data":{"id":"abc"}}',
      BASE_ENV.SASPAY_WEBHOOK_SECRET,
      now,
    );
    const r = provider.webhookProvider.verifySignature(raw, headers);
    expect(r.valid).toBe(true);
  });

  it('rejects a payload with the wrong HMAC', () => {
    const now = Math.floor(Date.now() / 1000);
    const { raw, headers } = signedRequest('{"event":"x"}', 'wrong-secret', now);
    const r = provider.webhookProvider.verifySignature(raw, headers);
    expect(r.valid).toBe(false);
    expect(r.reason).toMatch(/HMAC mismatch/);
  });

  it('rejects a replayed payload older than 300s', () => {
    const now = Math.floor(Date.now() / 1000);
    const oldTs = now - 400; // 6min40 — outside window
    const { raw, headers } = signedRequest(
      '{"event":"transaction.success"}',
      BASE_ENV.SASPAY_WEBHOOK_SECRET,
      oldTs,
    );
    const r = provider.webhookProvider.verifySignature(raw, headers);
    expect(r.valid).toBe(false);
    expect(r.reason).toMatch(/replay window/);
  });

  it('rejects a payload with missing signature header', () => {
    const r = provider.webhookProvider.verifySignature(Buffer.from('{}'), {
      'x-webhook-timestamp': '1733745600',
    });
    expect(r.valid).toBe(false);
    expect(r.reason).toMatch(/missing x-webhook-signature/);
  });

  it('rejects a payload with missing timestamp header', () => {
    const r = provider.webhookProvider.verifySignature(Buffer.from('{}'), {
      'x-webhook-signature': 'deadbeef',
    });
    expect(r.valid).toBe(false);
    expect(r.reason).toMatch(/missing x-webhook-timestamp/);
  });

  it('rejects a non-numeric timestamp', () => {
    const r = provider.webhookProvider.verifySignature(Buffer.from('{}'), {
      'x-webhook-signature': 'deadbeef',
      'x-webhook-timestamp': 'yesterday',
    });
    expect(r.valid).toBe(false);
    expect(r.reason).toMatch(/not numeric/);
  });
});

// ───────────────────────────────────────────────────────────────────────
describe('extractIds', () => {
  const provider = freshProvider();

  it('reads id + reference + status from envelope .data', () => {
    const payload = {
      event: 'transaction.success',
      data: { id: 'tx_123', reference: 'order_456', status: 'SUCCESS' },
    };
    const ids = provider.webhookProvider.extractIds(payload);
    expect(ids.externalId).toBe('tx_123');
    expect(ids.eventType).toBe('transaction.success');
    expect(ids.kind).toBe('paid');
  });

  it('falls back to flat shape when .data is absent', () => {
    const payload = { id: 'tx_flat', status: 'SUCCESS', reference: 'order_flat' };
    const ids = provider.webhookProvider.extractIds(payload);
    expect(ids.externalId).toBe('tx_flat');
    expect(ids.kind).toBe('paid');
  });
});

// ───────────────────────────────────────────────────────────────────────
describe('charge (softpay flow)', () => {
  it('posts to /payments/softpay/ with converted amount + idempotency key', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 'pay_abc',
          status: 'PENDING',
          checkout_url: 'https://pay.saspay.me/checkout/xyz',
        }),
        { status: 201 },
      ),
    );

    const provider = freshProvider();
    const result = await provider.charge({
      amount: 2500,
      currency: 'XOF',
      customer: { email: 'c@x.io', name: 'Awa Sossou', phone: '+22997505050' },
      metadata: { network: 'mtn_bj' },
      externalRef: 'order_123',
      successUrl: 'https://app.io/success',
      failureUrl: 'https://app.io/fail',
    });

    expect(result.providerChargeId).toBe('pay_abc');
    expect(result.paymentUrl).toBe('https://pay.saspay.me/checkout/xyz');
    expect(result.status).toBe('PENDING');

    expect(fetchSpy).toHaveBeenCalledOnce();
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(String(url)).toContain('/payments/softpay/');
    const sent = JSON.parse(String((init as RequestInit).body)) as Record<string, unknown>;
    expect(sent.amount).toBe('2500.00'); // XOF zero-decimal conversion
    expect(sent.network).toBe('mtn_bj');
    expect(sent.return_url).toBe('https://app.io/success');
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers['Idempotency-Key']).toBe('order_123');
    expect(headers.Authorization).toBe('Bearer sk_test_fake_key_for_tests');
  });

  it('throws when no network is resolvable (neither metadata nor default)', async () => {
    // Freshly created provider with no default network.
    const { SASPAY_DEFAULT_NETWORK: _unused, ...envNoDefault } = BASE_ENV;
    void _unused;
    const provider = createSaspayProvider(envNoDefault);
    await expect(
      provider.charge({
        amount: 1000,
        currency: 'XOF',
        customer: { email: 'c@x.io' },
        externalRef: 'o_1',
        successUrl: 'https://x',
        failureUrl: 'https://x',
      }),
    ).rejects.toThrow(/network is required/);
  });
});

describe('charge (checkout flow)', () => {
  it('posts to /checkout-sessions/ without Idempotency-Key', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 'cs_abc',
          checkout_url: 'https://pay.saspay.me/checkout/kZ2v',
          status: 'PENDING',
        }),
        { status: 201 },
      ),
    );
    const provider = freshProvider({ SASPAY_CHARGE_FLOW: 'checkout' });
    const result = await provider.charge({
      amount: 5000,
      currency: 'XOF',
      customer: { email: 'c@x.io', name: 'Awa Sossou' },
      externalRef: 'order_cs_1',
      successUrl: 'https://app.io/success',
      failureUrl: 'https://app.io/fail',
    });
    expect(result.providerChargeId).toBe('cs_abc');
    expect(result.paymentUrl).toContain('/checkout/');

    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(String(url)).toContain('/checkout-sessions/');
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers['Idempotency-Key']).toBeUndefined();
  });
});

// ───────────────────────────────────────────────────────────────────────
describe('factory validation', () => {
  it('throws when SASPAY_API_URL is missing', () => {
    expect(() =>
      createSaspayProvider({
        SASPAY_API_URL: '',
        SASPAY_API_KEY: 'sk_test',
        SASPAY_WEBHOOK_SECRET: 'wh_test',
      }),
    ).toThrow(/SASPAY_API_URL is required/);
  });

  it('throws when SASPAY_WEBHOOK_SECRET is missing', () => {
    expect(() =>
      createSaspayProvider({
        SASPAY_API_URL: 'https://x',
        SASPAY_API_KEY: 'sk_test',
        SASPAY_WEBHOOK_SECRET: '',
      }),
    ).toThrow(/SASPAY_WEBHOOK_SECRET is required/);
  });
});
