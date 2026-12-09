import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import crypto from 'node:crypto';
import { createStripeProvider } from './stripe';

describe('Stripe provider', () => {
  const env = {
    STRIPE_API_URL: 'https://api.stripe.com/v1',
    STRIPE_SECRET_KEY: 'sk_test_fake',
    STRIPE_WEBHOOK_SECRET: 'whsec_fake',
  };

  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('factory', () => {
    it('throws when STRIPE_SECRET_KEY is missing', () => {
      expect(() =>
        createStripeProvider({
          STRIPE_SECRET_KEY: '',
          STRIPE_WEBHOOK_SECRET: 'whsec_x',
        }),
      ).toThrow(/STRIPE_SECRET_KEY/);
    });

    it('throws when STRIPE_WEBHOOK_SECRET is missing', () => {
      expect(() =>
        createStripeProvider({
          STRIPE_SECRET_KEY: 'sk_test_x',
          STRIPE_WEBHOOK_SECRET: '',
        }),
      ).toThrow(/STRIPE_WEBHOOK_SECRET/);
    });

    it('exposes name "stripe"', () => {
      const p = createStripeProvider(env);
      expect(p.name).toBe('stripe');
      expect(p.webhookProvider.name).toBe('stripe');
    });
  });

  describe('charge()', () => {
    it('POSTs to /checkout/sessions with form-encoded body + idempotency key', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 'cs_test_123',
            url: 'https://checkout.stripe.com/pay/cs_test_123',
            status: 'open',
          }),
          { status: 200 },
        ),
      );

      const p = createStripeProvider(env);
      const result = await p.charge({
        amount: 2500, // 25.00 USD → 2500 cents
        currency: 'USD',
        customer: { email: 'alice@example.test', name: 'Alice' },
        successUrl: 'https://example.test/success',
        failureUrl: 'https://example.test/fail',
        externalRef: 'order_abc_123',
      });

      expect(result).toEqual({
        providerChargeId: 'cs_test_123',
        paymentUrl: 'https://checkout.stripe.com/pay/cs_test_123',
        status: 'PENDING',
      });

      const [, init] = fetchMock.mock.calls[0]!;
      const call = init as RequestInit;
      const headers = call.headers as Record<string, string>;
      expect(headers['Authorization']).toBe('Bearer sk_test_fake');
      expect(headers['Content-Type']).toBe('application/x-www-form-urlencoded');
      expect(headers['Idempotency-Key']).toBe('order_abc_123');

      const body = call.body as string;
      expect(body).toContain('mode=payment');
      expect(body).toContain('client_reference_id=order_abc_123');
      expect(body).toContain(encodeURIComponent('line_items[0][price_data][currency]'));
      // 2500 appears as unit_amount (URLSearchParams keeps integers as-is)
      expect(body).toContain('=2500');
    });

    it('throws on HTTP error with Stripe-style error message', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { message: 'No such price' } }), { status: 400 }),
      );
      const p = createStripeProvider(env);
      await expect(
        p.charge({
          amount: 1,
          currency: 'USD',
          customer: {},
          successUrl: 'x',
          failureUrl: 'x',
          externalRef: 'ref',
        }),
      ).rejects.toThrow(/Stripe charge failed \(400\): No such price/);
    });
  });

  describe('refund()', () => {
    it('refuses Checkout Session id (cs_...) and returns FAILED', async () => {
      const p = createStripeProvider(env);
      const result = await p.refund!({
        providerChargeId: 'cs_test_123',
        amount: 100,
      });
      expect(result).toEqual({ providerRefundId: '', status: 'FAILED' });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('POSTs /refunds with payment_intent for pi_* ids', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 're_test_1', status: 'succeeded' }), { status: 200 }),
      );
      const p = createStripeProvider(env);
      const result = await p.refund!({ providerChargeId: 'pi_test_1', amount: 500 });
      expect(result).toEqual({ providerRefundId: 're_test_1', status: 'COMPLETED' });

      const [, init] = fetchMock.mock.calls[0]!;
      const body = (init as RequestInit).body as string;
      expect(body).toContain('payment_intent=pi_test_1');
      expect(body).toContain('amount=500');
    });
  });

  describe('webhookProvider.verifySignature()', () => {
    function sign(secret: string, ts: number, payload: string): string {
      return crypto.createHmac('sha256', secret).update(`${ts}.${payload}`).digest('hex');
    }

    it('accepts a valid signature within tolerance', () => {
      const p = createStripeProvider(env);
      const raw = Buffer.from(JSON.stringify({ id: 'evt_1', type: 'test' }));
      const ts = Math.floor(Date.now() / 1000);
      const sig = sign('whsec_fake', ts, raw.toString('utf8'));
      const result = p.webhookProvider.verifySignature(raw, {
        'stripe-signature': `t=${ts},v1=${sig}`,
      });
      expect(result).toEqual({ valid: true });
    });

    it('rejects a mismatched signature', () => {
      const p = createStripeProvider(env);
      const raw = Buffer.from('{"id":"evt_2","type":"t"}');
      const ts = Math.floor(Date.now() / 1000);
      const result = p.webhookProvider.verifySignature(raw, {
        'stripe-signature': `t=${ts},v1=${'0'.repeat(64)}`,
      });
      expect(result.valid).toBe(false);
      expect(result.reason).toMatch(/signature mismatch/);
    });

    it('rejects a timestamp outside the tolerance window', () => {
      const p = createStripeProvider(env);
      const raw = Buffer.from('{"id":"evt_3","type":"t"}');
      const ts = Math.floor(Date.now() / 1000) - 10_000;
      const sig = sign('whsec_fake', ts, raw.toString('utf8'));
      const result = p.webhookProvider.verifySignature(raw, {
        'stripe-signature': `t=${ts},v1=${sig}`,
      });
      expect(result.valid).toBe(false);
      expect(result.reason).toMatch(/tolerance/);
    });

    it('rejects a missing stripe-signature header', () => {
      const p = createStripeProvider(env);
      const raw = Buffer.from('{}');
      const result = p.webhookProvider.verifySignature(raw, {});
      expect(result.valid).toBe(false);
      expect(result.reason).toMatch(/missing stripe-signature/);
    });

    it('rejects a malformed stripe-signature header', () => {
      const p = createStripeProvider(env);
      const raw = Buffer.from('{}');
      const result = p.webhookProvider.verifySignature(raw, {
        'stripe-signature': 'nope',
      });
      expect(result.valid).toBe(false);
      expect(result.reason).toMatch(/malformed/);
    });
  });

  describe('webhookProvider.parsePayload / extractIds', () => {
    it('parses valid JSON into a StripeWebhookPayload', () => {
      const p = createStripeProvider(env);
      const raw = Buffer.from(
        JSON.stringify({
          id: 'evt_42',
          type: 'checkout.session.completed',
          data: { object: { id: 'cs_test_42', client_reference_id: 'order_42' } },
        }),
      );
      const payload = p.webhookProvider.parsePayload(raw);
      expect(payload.id).toBe('evt_42');
      expect(payload.type).toBe('checkout.session.completed');
    });

    it('throws on non-JSON payload', () => {
      const p = createStripeProvider(env);
      expect(() => p.webhookProvider.parsePayload(Buffer.from('not-json'))).toThrow(
        /not valid JSON/,
      );
    });

    it('extractIds prefers client_reference_id and normalizes to "paid"', () => {
      const p = createStripeProvider(env);
      const ids = p.webhookProvider.extractIds({
        id: 'evt_55',
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_X',
            client_reference_id: 'order_55',
            payment_intent: 'pi_55',
          },
        },
      });
      expect(ids).toEqual({
        externalId: 'order_55',
        eventType: 'checkout.session.completed',
        kind: 'paid',
      });
    });

    it('normalizes charge.refunded → refunded and payment_intent.payment_failed → failed', () => {
      const p = createStripeProvider(env);
      expect(
        p.webhookProvider.extractIds({
          id: 'evt_r',
          type: 'charge.refunded',
          data: { object: { id: 'ch_r' } },
        }).kind,
      ).toBe('refunded');
      expect(
        p.webhookProvider.extractIds({
          id: 'evt_f',
          type: 'payment_intent.payment_failed',
          data: { object: { id: 'pi_f' } },
        }).kind,
      ).toBe('failed');
    });
  });
});
