import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createPaypalProvider, toPaypalAmount, normalizeEventType } from './paypal';

describe('PayPal provider', () => {
  const env = {
    PAYPAL_MODE: 'sandbox' as const,
    PAYPAL_CLIENT_ID: 'AcTestClientId',
    PAYPAL_CLIENT_SECRET: 'ECTestSecret',
    PAYPAL_WEBHOOK_ID: 'WH-TEST-ID-123',
  };

  let fetchMock: ReturnType<typeof vi.fn>;

  function tokenResponse() {
    return new Response(
      JSON.stringify({ access_token: 'A21AA-token', expires_in: 3600, token_type: 'Bearer' }),
      { status: 200 },
    );
  }

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('factory', () => {
    it('throws when PAYPAL_CLIENT_ID is missing', () => {
      expect(() =>
        createPaypalProvider({
          ...env,
          PAYPAL_CLIENT_ID: '',
        }),
      ).toThrow(/PAYPAL_CLIENT_ID/);
    });

    it('throws when PAYPAL_CLIENT_SECRET is missing', () => {
      expect(() =>
        createPaypalProvider({
          ...env,
          PAYPAL_CLIENT_SECRET: '',
        }),
      ).toThrow(/PAYPAL_CLIENT_SECRET/);
    });

    it('throws when PAYPAL_WEBHOOK_ID is missing', () => {
      expect(() =>
        createPaypalProvider({
          ...env,
          PAYPAL_WEBHOOK_ID: '',
        }),
      ).toThrow(/PAYPAL_WEBHOOK_ID/);
    });

    it('exposes name "paypal"', () => {
      const p = createPaypalProvider(env);
      expect(p.name).toBe('paypal');
      expect(p.webhookProvider.name).toBe('paypal');
    });
  });

  describe('toPaypalAmount', () => {
    it('formats 2-decimal currencies (USD/EUR) as X.XX', () => {
      expect(toPaypalAmount(2500, 'USD')).toBe('25.00');
      expect(toPaypalAmount(2500, 'EUR')).toBe('25.00');
      expect(toPaypalAmount(1, 'USD')).toBe('0.01');
      expect(toPaypalAmount(100, 'USD')).toBe('1.00');
    });

    it('formats 0-decimal currencies (JPY) as integer', () => {
      expect(toPaypalAmount(2500, 'JPY')).toBe('2500');
      expect(toPaypalAmount(1, 'KRW')).toBe('1');
    });

    it('rejects XOF (not supported by PayPal)', () => {
      expect(() => toPaypalAmount(2500, 'XOF')).toThrow(/does not support/i);
      expect(() => toPaypalAmount(2500, 'XAF')).toThrow(/does not support/i);
    });
  });

  describe('normalizeEventType', () => {
    it('maps capture completed → paid', () => {
      expect(normalizeEventType('PAYMENT.CAPTURE.COMPLETED')).toBe('paid');
      expect(normalizeEventType('CHECKOUT.ORDER.COMPLETED')).toBe('paid');
    });

    it('maps refund events → refunded', () => {
      expect(normalizeEventType('PAYMENT.CAPTURE.REFUNDED')).toBe('refunded');
      expect(normalizeEventType('PAYMENT.CAPTURE.REVERSED')).toBe('refunded');
    });

    it('maps denied/voided → failed', () => {
      expect(normalizeEventType('PAYMENT.CAPTURE.DENIED')).toBe('failed');
      expect(normalizeEventType('CHECKOUT.ORDER.VOIDED')).toBe('failed');
    });

    it('maps unknown → other', () => {
      expect(normalizeEventType('PAYMENT.AUTHORIZATION.CREATED')).toBe('other');
    });
  });

  describe('charge()', () => {
    it('performs OAuth, POSTs /v2/checkout/orders with reference_id + idempotency, returns approve URL', async () => {
      fetchMock.mockResolvedValueOnce(tokenResponse());
      fetchMock.mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: '3ABC456DEF789',
            status: 'PAYER_ACTION_REQUIRED',
            links: [
              { rel: 'self', href: 'https://api-m.sandbox.paypal.com/v2/checkout/orders/3ABC' },
              {
                rel: 'payer-action',
                href: 'https://www.sandbox.paypal.com/checkoutnow?token=3ABC',
              },
            ],
          }),
          { status: 201 },
        ),
      );
      const p = createPaypalProvider(env);
      const result = await p.charge({
        amount: 2500,
        currency: 'USD',
        customer: { email: 'alice@example.test' },
        successUrl: 'https://example.test/success',
        failureUrl: 'https://example.test/fail',
        externalRef: 'order_abc_123',
      });
      expect(result).toEqual({
        providerChargeId: '3ABC456DEF789',
        paymentUrl: 'https://www.sandbox.paypal.com/checkoutnow?token=3ABC',
        status: 'PENDING',
      });

      // Assert OAuth call shape
      const [tokenUrl, tokenInit] = fetchMock.mock.calls[0]!;
      expect(tokenUrl).toBe('https://api-m.sandbox.paypal.com/v1/oauth2/token');
      const tokenHeaders = (tokenInit as RequestInit).headers as Record<string, string>;
      expect(tokenHeaders.Authorization).toMatch(/^Basic /);
      expect((tokenInit as RequestInit).body).toBe('grant_type=client_credentials');

      // Assert Orders create call shape
      const [orderUrl, orderInit] = fetchMock.mock.calls[1]!;
      expect(orderUrl).toBe('https://api-m.sandbox.paypal.com/v2/checkout/orders');
      const orderHeaders = (orderInit as RequestInit).headers as Record<string, string>;
      expect(orderHeaders.Authorization).toBe('Bearer A21AA-token');
      expect(orderHeaders['PayPal-Request-Id']).toBe('order_abc_123');
      const parsed = JSON.parse((orderInit as RequestInit).body as string);
      expect(parsed.intent).toBe('CAPTURE');
      expect(parsed.purchase_units[0].reference_id).toBe('order_abc_123');
      expect(parsed.purchase_units[0].amount).toEqual({ currency_code: 'USD', value: '25.00' });
    });

    it('throws with PayPal error message on 400', async () => {
      fetchMock.mockResolvedValueOnce(tokenResponse());
      fetchMock.mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            name: 'UNPROCESSABLE_ENTITY',
            message: 'The requested action could not be performed',
            details: [{ description: 'currency_code is not supported' }],
          }),
          { status: 400 },
        ),
      );
      const p = createPaypalProvider(env);
      await expect(
        p.charge({
          amount: 2500,
          currency: 'USD',
          customer: { email: 'alice@example.test' },
          successUrl: 'https://example.test/success',
          failureUrl: 'https://example.test/fail',
          externalRef: 'order_abc_999',
        }),
      ).rejects.toThrow(/could not be performed/i);
    });

    it('rejects XOF loudly (not supported by PayPal)', async () => {
      const p = createPaypalProvider(env);
      await expect(
        p.charge({
          amount: 2500,
          currency: 'XOF',
          customer: { email: 'alice@example.test' },
          successUrl: 'https://example.test/success',
          failureUrl: 'https://example.test/fail',
          externalRef: 'order_xof_1',
        }),
      ).rejects.toThrow(/does not support/i);
      // No fetch calls should have been made (currency check is pre-flight).
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('caches the access token between calls', async () => {
      const orderResponse = () =>
        new Response(
          JSON.stringify({
            id: '3ABC456DEF789',
            links: [{ rel: 'payer-action', href: 'https://x.test/approve' }],
          }),
          { status: 201 },
        );
      fetchMock.mockResolvedValueOnce(tokenResponse());
      fetchMock.mockResolvedValueOnce(orderResponse());
      fetchMock.mockResolvedValueOnce(orderResponse());
      const p = createPaypalProvider(env);
      await p.charge({
        amount: 1000,
        currency: 'USD',
        customer: { email: 'a@b.test' },
        successUrl: 'https://x.test/ok',
        failureUrl: 'https://x.test/fail',
        externalRef: 'ref1',
      });
      await p.charge({
        amount: 1000,
        currency: 'USD',
        customer: { email: 'a@b.test' },
        successUrl: 'https://x.test/ok',
        failureUrl: 'https://x.test/fail',
        externalRef: 'ref2',
      });
      // 1 token call + 2 order calls = 3; without caching it would be 4.
      expect(fetchMock).toHaveBeenCalledTimes(3);
    });
  });

  describe('refund()', () => {
    it('POSTs /v2/payments/captures/{id}/refund and maps COMPLETED', async () => {
      fetchMock.mockResolvedValueOnce(tokenResponse());
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'REF-9ABC-DEF', status: 'COMPLETED' }), { status: 201 }),
      );
      const p = createPaypalProvider(env);
      const r = await p.refund!({ providerChargeId: 'CAPTURE-ABC-123' });
      expect(r).toEqual({ providerRefundId: 'REF-9ABC-DEF', status: 'COMPLETED' });
      const [url] = fetchMock.mock.calls[1]!;
      expect(url).toBe(
        'https://api-m.sandbox.paypal.com/v2/payments/captures/CAPTURE-ABC-123/refund',
      );
    });

    it('returns FAILED on non-2xx without throwing', async () => {
      fetchMock.mockResolvedValueOnce(tokenResponse());
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'Capture not found' }), { status: 404 }),
      );
      const p = createPaypalProvider(env);
      const r = await p.refund!({ providerChargeId: 'CAPTURE-404' });
      expect(r.status).toBe('FAILED');
    });
  });

  describe('webhookProvider.verifySignature (shape only)', () => {
    const SIG_HEADERS = {
      'paypal-transmission-id': 'tx-id-1',
      'paypal-transmission-time': '2026-12-10T12:34:56Z',
      'paypal-transmission-sig': 'sig-b64-xxx',
      'paypal-cert-url': 'https://api.paypal.com/v1/notifications/certs/CERT-ID',
      'paypal-auth-algo': 'SHA256withRSA',
    };

    it('accepts well-formed headers', () => {
      const p = createPaypalProvider(env);
      const r = p.webhookProvider.verifySignature(Buffer.from('{"id":"x"}'), { ...SIG_HEADERS });
      expect(r.valid).toBe(true);
    });

    it('rejects when a required header is missing', () => {
      const p = createPaypalProvider(env);
      const headersMissing = { ...SIG_HEADERS } as Record<string, string>;
      delete headersMissing['paypal-transmission-sig'];
      const r = p.webhookProvider.verifySignature(Buffer.from('{}'), headersMissing);
      expect(r.valid).toBe(false);
      expect(r.reason).toMatch(/transmission-sig/);
    });
  });

  describe('webhookProvider.parsePayload', () => {
    it('parses a valid JSON envelope', () => {
      const p = createPaypalProvider(env);
      const raw = Buffer.from(
        JSON.stringify({
          id: 'WH-EVT-1',
          event_type: 'PAYMENT.CAPTURE.COMPLETED',
          resource: { id: 'CAP-1', custom_id: 'order_abc_123' },
        }),
      );
      const parsed = p.webhookProvider.parsePayload(raw);
      expect(parsed.id).toBe('WH-EVT-1');
      expect(parsed.event_type).toBe('PAYMENT.CAPTURE.COMPLETED');
    });

    it('throws on non-JSON body', () => {
      const p = createPaypalProvider(env);
      expect(() => p.webhookProvider.parsePayload(Buffer.from('not-json'))).toThrow();
    });
  });

  describe('webhookProvider.extractIds', () => {
    it('prefers resource.custom_id (our Order id)', () => {
      const p = createPaypalProvider(env);
      const ids = p.webhookProvider.extractIds({
        id: 'WH-1',
        event_type: 'PAYMENT.CAPTURE.COMPLETED',
        resource: { id: 'CAP-9', custom_id: 'order_abc_123' },
      });
      expect(ids.externalId).toBe('order_abc_123');
      expect(ids.kind).toBe('paid');
      expect(ids.eventType).toBe('PAYMENT.CAPTURE.COMPLETED');
    });

    it('falls back to resource.id when custom_id missing', () => {
      const p = createPaypalProvider(env);
      const ids = p.webhookProvider.extractIds({
        id: 'WH-2',
        event_type: 'PAYMENT.CAPTURE.REFUNDED',
        resource: { id: 'CAP-10' },
      });
      expect(ids.externalId).toBe('CAP-10');
      expect(ids.kind).toBe('refunded');
    });

    it('extracts related_ids.order_id for refund-like events', () => {
      const p = createPaypalProvider(env);
      const ids = p.webhookProvider.extractIds({
        id: 'WH-3',
        event_type: 'PAYMENT.CAPTURE.REFUNDED',
        resource: {
          id: 'REF-99',
          supplementary_data: { related_ids: { order_id: 'order_from_related_1' } },
        },
      });
      expect(ids.externalId).toBe('order_from_related_1');
    });
  });

  describe('verifyWebhookSignature (async RSA via PayPal API)', () => {
    const headers = {
      'paypal-transmission-id': 'tx-id-1',
      'paypal-transmission-time': '2026-12-10T12:34:56Z',
      'paypal-transmission-sig': 'sig-b64-xxx',
      'paypal-cert-url': 'https://api.paypal.com/v1/notifications/certs/CERT-ID',
      'paypal-auth-algo': 'SHA256withRSA',
    };
    const body = Buffer.from(JSON.stringify({ id: 'WH-1', event_type: 'anything' }));

    it('returns valid when PayPal verify API returns SUCCESS', async () => {
      fetchMock.mockResolvedValueOnce(tokenResponse());
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({ verification_status: 'SUCCESS' }), { status: 200 }),
      );
      const p = createPaypalProvider(env);
      const r = await p.verifyWebhookSignature(body, headers);
      expect(r.valid).toBe(true);
      const [verifyUrl, verifyInit] = fetchMock.mock.calls[1]!;
      expect(verifyUrl).toBe(
        'https://api-m.sandbox.paypal.com/v1/notifications/verify-webhook-signature',
      );
      const parsed = JSON.parse((verifyInit as RequestInit).body as string);
      expect(parsed.webhook_id).toBe('WH-TEST-ID-123');
      expect(parsed.transmission_id).toBe('tx-id-1');
    });

    it('returns invalid when PayPal returns FAILURE', async () => {
      fetchMock.mockResolvedValueOnce(tokenResponse());
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({ verification_status: 'FAILURE' }), { status: 200 }),
      );
      const p = createPaypalProvider(env);
      const r = await p.verifyWebhookSignature(body, headers);
      expect(r.valid).toBe(false);
      expect(r.reason).toMatch(/FAILURE/);
    });

    it('rejects cert_url not on paypal.com', async () => {
      const p = createPaypalProvider(env);
      const r = await p.verifyWebhookSignature(body, {
        ...headers,
        'paypal-cert-url': 'https://attacker.example.com/cert',
      });
      expect(r.valid).toBe(false);
      expect(r.reason).toMatch(/paypal\.com/);
      // No fetch calls — pre-flight check is strict.
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('rejects missing signature headers', async () => {
      const p = createPaypalProvider(env);
      const r = await p.verifyWebhookSignature(body, {});
      expect(r.valid).toBe(false);
      expect(r.reason).toMatch(/missing signature/i);
    });
  });
});
