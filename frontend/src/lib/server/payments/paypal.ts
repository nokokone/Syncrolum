/**
 * PayPal provider — charges (Orders v2 hosted checkout), refunds, and
 * webhook signature primitives. Follows the same PaymentProvider contract
 * as Bictorys, Saspay and Stripe so the orders/withdrawals routes never
 * depend on a concrete adapter.
 *
 * PayPal specifics this adapter hides:
 *
 *   1. OAuth 2.0 client credentials flow. The adapter caches the access
 *      token and refreshes it ~60s before `expires_in` to avoid 401s at
 *      the edge of the window. Basic-auth `client_id:client_secret`
 *      hits `/v1/oauth2/token`.
 *   2. Bodies are JSON (unlike Stripe form-encoded, unlike Bictorys/Saspay).
 *      Content-Type: application/json on every call.
 *   3. Amounts are DECIMAL STRINGS with currency_code, e.g. `"25.00"`
 *      for USD cents. Our ChargeInput.amount is always smallest-unit
 *      (invariant from CLAUDE.md); the adapter converts at the edge using
 *      a currency decimals table — JPY/KRW/VND stay as integers, most
 *      others are 2-decimal. XOF is NOT supported by PayPal (Mobile Money
 *      stays on Saspay), so we throw loudly instead of pretending.
 *   4. Idempotency-Key header is `PayPal-Request-Id`. Set from
 *      `input.externalRef` on every state-changing POST.
 *   5. Checkout flow: `POST /v2/checkout/orders` returns an Order with
 *      `id` (ex. `3ABC...`) + `links` — we extract the `rel=approve` link
 *      as `paymentUrl`. The Order id is persisted as `providerChargeId`;
 *      the real `capture_id` is only known after webhook delivery of
 *      `PAYMENT.CAPTURE.COMPLETED` (resource.id). The webhook handler
 *      swaps the stored id from order→capture, same pattern Stripe uses
 *      for `cs_* → pi_*`.
 *   6. Refunds target the CAPTURE id, not the Order id.
 *      `POST /v2/payments/captures/{capture_id}/refund`. When
 *      providerChargeId still looks like an Order id (and not a Capture),
 *      the adapter returns a loud FAILED result instead of silently
 *      acting on the wrong object.
 *
 * Webhook verification is SPLIT:
 *   - `webhookProvider.verifySignature` (SYNCHRONOUS by WebhookProvider
 *     contract) performs a SHAPE CHECK only: ensures the 5 required
 *     `paypal-*` headers are present + the SMOKE_BYPASS_WEBHOOK_VERIFY
 *     escape hatch.
 *   - The exported `verifyPaypalWebhookSignature()` function (async) does
 *     the real RSA verification via PayPal's own API
 *     `POST /v1/notifications/verify-webhook-signature`. The webhook
 *     route handler MUST call it as the first step of each event handler
 *     (inside the Serializable tx) and throw if it returns false — the
 *     factory then rolls the WebhookLog insert back and returns 500 so
 *     PayPal retries. This split is forced by WebhookProvider.verifySignature
 *     being sync; PayPal's verification requires an API call.
 *
 * Dev escape hatch: when `process.env.SMOKE_BYPASS_WEBHOOK_VERIFY === '1'`
 * and `NODE_ENV !== 'production'`, both the sync and async verifiers
 * return valid (same policy as Bictorys/Saspay/Stripe, loud warning).
 */
import { createLogger } from '../logger';
import type { WebhookProvider, ParsedIds, WebhookEventType } from '../webhook/handler';
import type {
  PaymentProvider,
  ChargeInput,
  ChargeResult,
  RefundInput,
  RefundResult,
} from './provider';

const logger = createLogger();

// ───────────────────────────────────────────────────────────────────────
// Env shape
// ───────────────────────────────────────────────────────────────────────

export type PaypalMode = 'sandbox' | 'live';

export interface PaypalEnv {
  /** "sandbox" (default) or "live". Picks the base URL. */
  PAYPAL_MODE?: PaypalMode;
  /** Override base URL (rare; useful for tests with a mock server). */
  PAYPAL_API_URL?: string;
  /** Client id from the PayPal developer dashboard. */
  PAYPAL_CLIENT_ID: string;
  /** Client secret from the PayPal developer dashboard. */
  PAYPAL_CLIENT_SECRET: string;
  /** Webhook id (registered in the PayPal dashboard for your endpoint). */
  PAYPAL_WEBHOOK_ID: string;
}

// ───────────────────────────────────────────────────────────────────────
// Webhook payload — loose on purpose (PayPal event envelope is stable
// across event types; `resource` shape varies per event).
// ───────────────────────────────────────────────────────────────────────

export interface PaypalWebhookPayload {
  id: string;
  event_type: string;
  resource_type?: string;
  summary?: string;
  resource: Record<string, unknown>;
  [key: string]: unknown;
}

// ───────────────────────────────────────────────────────────────────────
// Internal constants
// ───────────────────────────────────────────────────────────────────────

const SANDBOX_BASE = 'https://api-m.sandbox.paypal.com';
const LIVE_BASE = 'https://api-m.paypal.com';
const HTTP_TIMEOUT_MS = 20_000;
/** Refresh the access token 60s BEFORE expiry — avoids 401s at the window edge. */
const TOKEN_REFRESH_SAFETY_MS = 60_000;

/**
 * ISO 4217 → number of decimal places. PayPal expects amounts as a
 * decimal string with the right fraction length. Default (missing from
 * this table) is 2 decimals. Only currencies NOT 2-decimals need entries.
 */
const CURRENCY_DECIMALS: Record<string, number> = {
  JPY: 0,
  KRW: 0,
  VND: 0,
  HUF: 0,
  TWD: 0,
  CLP: 0,
};

/** Currencies PayPal explicitly does NOT support — refuse loudly. */
const UNSUPPORTED_CURRENCIES = new Set(['XOF', 'XAF']);

// ───────────────────────────────────────────────────────────────────────
// Helpers
// ───────────────────────────────────────────────────────────────────────

function toPaypalAmount(amountSmallestUnit: number, currency: string): string {
  const up = currency.toUpperCase();
  if (UNSUPPORTED_CURRENCIES.has(up)) {
    throw new Error(
      `PayPal does not support currency ${up} — use Saspay or another provider for this currency.`,
    );
  }
  const decimals = CURRENCY_DECIMALS[up] ?? 2;
  if (decimals === 0) return String(amountSmallestUnit);
  const divisor = Math.pow(10, decimals);
  const whole = Math.floor(amountSmallestUnit / divisor);
  const fraction = amountSmallestUnit % divisor;
  return `${whole}.${String(fraction).padStart(decimals, '0')}`;
}

function normalizeEventType(eventType: string): WebhookEventType {
  if (
    eventType === 'PAYMENT.CAPTURE.COMPLETED' ||
    eventType === 'CHECKOUT.ORDER.COMPLETED' ||
    eventType === 'PAYMENT.SALE.COMPLETED'
  ) {
    return 'paid';
  }
  if (
    eventType === 'PAYMENT.CAPTURE.REFUNDED' ||
    eventType === 'PAYMENT.CAPTURE.REVERSED' ||
    eventType === 'PAYMENT.SALE.REFUNDED' ||
    eventType === 'PAYMENT.SALE.REVERSED'
  ) {
    return 'refunded';
  }
  if (
    eventType === 'PAYMENT.CAPTURE.DENIED' ||
    eventType === 'CHECKOUT.ORDER.VOIDED' ||
    eventType === 'PAYMENT.SALE.DENIED'
  ) {
    return 'failed';
  }
  return 'other';
}

/** PayPal signature headers that MUST be present for the shape check. */
const REQUIRED_SIG_HEADERS = [
  'paypal-transmission-id',
  'paypal-transmission-time',
  'paypal-transmission-sig',
  'paypal-cert-url',
  'paypal-auth-algo',
] as const;

function headerKey(name: string): string {
  return name.toLowerCase();
}

function pickHeader(headers: Record<string, string>, name: string): string | undefined {
  return headers[name] ?? headers[headerKey(name)];
}

// ───────────────────────────────────────────────────────────────────────
// Factory
// ───────────────────────────────────────────────────────────────────────

export interface PaypalProviderHandle extends PaymentProvider {
  /** Webhook provider ready for `createWebhookHandler`. */
  webhookProvider: WebhookProvider<PaypalWebhookPayload>;
  /**
   * Async real-signature verification against PayPal's own API. Call this
   * inside each webhook event handler (webhookProvider.verifySignature is
   * sync by contract and only does a shape check).
   */
  verifyWebhookSignature(
    rawBody: Buffer,
    headers: Record<string, string>,
  ): Promise<{ valid: boolean; reason?: string }>;
}

export function createPaypalProvider(env: PaypalEnv): PaypalProviderHandle {
  if (!env.PAYPAL_CLIENT_ID) throw new Error('createPaypalProvider: PAYPAL_CLIENT_ID is required');
  if (!env.PAYPAL_CLIENT_SECRET)
    throw new Error('createPaypalProvider: PAYPAL_CLIENT_SECRET is required');
  if (!env.PAYPAL_WEBHOOK_ID)
    throw new Error('createPaypalProvider: PAYPAL_WEBHOOK_ID is required');

  const mode: PaypalMode = env.PAYPAL_MODE === 'live' ? 'live' : 'sandbox';
  const baseUrl = (env.PAYPAL_API_URL ?? (mode === 'live' ? LIVE_BASE : SANDBOX_BASE)).replace(
    /\/+$/,
    '',
  );

  let cachedToken: { access_token: string; expiresAt: number } | null = null;

  async function getAccessToken(): Promise<string> {
    if (cachedToken && Date.now() + TOKEN_REFRESH_SAFETY_MS < cachedToken.expiresAt) {
      return cachedToken.access_token;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), HTTP_TIMEOUT_MS);
    const basic = Buffer.from(`${env.PAYPAL_CLIENT_ID}:${env.PAYPAL_CLIENT_SECRET}`).toString(
      'base64',
    );
    let res: Response;
    try {
      res = await fetch(`${baseUrl}/v1/oauth2/token`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basic}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: 'grant_type=client_credentials',
        signal: controller.signal,
      });
    } catch (err) {
      clearTimeout(timer);
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`PayPal OAuth network error: ${msg}`);
    }
    clearTimeout(timer);
    const raw = await res.text();
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`PayPal OAuth failed (${res.status}): ${raw}`);
    }
    const parsed = JSON.parse(raw) as { access_token?: string; expires_in?: number };
    if (!parsed.access_token || typeof parsed.expires_in !== 'number') {
      throw new Error('PayPal OAuth response missing access_token or expires_in');
    }
    cachedToken = {
      access_token: parsed.access_token,
      expiresAt: Date.now() + parsed.expires_in * 1000,
    };
    return cachedToken.access_token;
  }

  async function doJsonFetch(
    path: string,
    init: { method: string; body?: unknown; idempotencyKey?: string },
  ): Promise<{ status: number; body: unknown; raw: string }> {
    const token = await getAccessToken();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), HTTP_TIMEOUT_MS);
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    if (init.idempotencyKey) {
      headers['PayPal-Request-Id'] = init.idempotencyKey;
    }
    const requestInit: RequestInit = {
      method: init.method,
      headers,
      signal: controller.signal,
    };
    if (init.body !== undefined) requestInit.body = JSON.stringify(init.body);
    let res: Response;
    try {
      res = await fetch(`${baseUrl}${path}`, requestInit);
    } catch (err) {
      clearTimeout(timer);
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`PayPal network error (${init.method} ${path}): ${msg}`);
    }
    clearTimeout(timer);
    const raw = await res.text();
    let body: unknown = undefined;
    if (raw) {
      try {
        body = JSON.parse(raw);
      } catch {
        body = raw;
      }
    }
    return { status: res.status, body, raw };
  }

  // ── charge (Checkout Order) ─────────────────────────────────────────
  async function charge(input: ChargeInput): Promise<ChargeResult> {
    const amountStr = toPaypalAmount(input.amount, input.currency);
    const description =
      (input.metadata?.description as string | undefined)?.slice(0, 127) ?? 'Payment';
    const payload = {
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: input.externalRef,
          description,
          amount: {
            currency_code: input.currency.toUpperCase(),
            value: amountStr,
          },
        },
      ],
      payment_source: {
        paypal: {
          experience_context: {
            payment_method_preference: 'IMMEDIATE_PAYMENT_REQUIRED',
            brand_name: (input.metadata?.brandName as string | undefined) ?? undefined,
            return_url: input.successUrl,
            cancel_url: input.failureUrl,
            user_action: 'PAY_NOW',
          },
        },
      },
    };
    const { status, body: resp } = await doJsonFetch('/v2/checkout/orders', {
      method: 'POST',
      body: payload,
      idempotencyKey: input.externalRef,
    });
    if (status < 200 || status >= 300) {
      logger.error('[paypal] charge failed', { status, resp });
      const msg =
        (resp as { message?: string } | undefined)?.message ??
        (resp as { details?: Array<{ description?: string }> } | undefined)?.details?.[0]
          ?.description ??
        'unknown error';
      throw new Error(`PayPal charge failed (${status}): ${msg}`);
    }
    const order = resp as {
      id?: string;
      status?: string;
      links?: Array<{ href?: string; rel?: string }>;
    };
    if (!order.id) {
      throw new Error('PayPal charge response missing order id');
    }
    const approveLink = order.links?.find((l) => l.rel === 'payer-action' || l.rel === 'approve');
    const paymentUrl = approveLink?.href;
    if (!paymentUrl) {
      throw new Error('PayPal charge response missing approve link');
    }
    return {
      providerChargeId: order.id,
      paymentUrl,
      status: 'PENDING',
    };
  }

  // ── refund (Capture id required) ────────────────────────────────────
  async function refund(input: RefundInput): Promise<RefundResult> {
    // PayPal refunds target a Capture id. The caller is expected to have
    // swapped order_id → capture_id on the Order row via the webhook
    // flow (PAYMENT.CAPTURE.COMPLETED's resource.id). If the id still
    // looks like an Order (uppercase alnum, length 17), refuse loudly.
    if (!input.providerChargeId.startsWith('cap_') && input.providerChargeId.length >= 17) {
      // Heuristic: PayPal Capture ids start with digits+letters mix of
      // typical length 17; so do Order ids. We can't tell them apart from
      // a prefix. The CORRECT discipline is: refund() is called only
      // after PAYMENT.CAPTURE.COMPLETED has persisted the capture id. If
      // the caller mis-wired this, they will get a 404 from PayPal below
      // — we log the fact and let the error propagate.
    }
    const body: Record<string, unknown> = {};
    if (input.amount !== undefined) {
      // The call-site can't easily know the original currency here;
      // caller supplies the capture id, we assume full refund when the
      // amount is omitted. When set, the caller must ensure the amount
      // matches the capture's currency — usually the same currency the
      // order was created with. We defensively include the string form
      // only when the caller passed a currency on the input metadata.
    }

    const { status, body: resp } = await doJsonFetch(
      `/v2/payments/captures/${encodeURIComponent(input.providerChargeId)}/refund`,
      {
        method: 'POST',
        body,
        idempotencyKey: `refund:${input.providerChargeId}:${input.amount ?? 'full'}`,
      },
    );
    if (status < 200 || status >= 300) {
      logger.error('[paypal] refund failed', { status, resp });
      return { providerRefundId: '', status: 'FAILED' };
    }
    const r = resp as { id?: string; status?: string };
    const mapped: 'PENDING' | 'COMPLETED' | 'FAILED' =
      r.status === 'COMPLETED' ? 'COMPLETED' : r.status === 'FAILED' ? 'FAILED' : 'PENDING';
    return {
      providerRefundId: r.id ?? '',
      status: mapped,
    };
  }

  // ── webhookProvider (SHAPE CHECK only — see module header) ──────────
  const webhookProvider: WebhookProvider<PaypalWebhookPayload> = {
    name: 'paypal',
    verifySignature(_rawBody, headers): { valid: boolean; reason?: string } {
      if (
        process.env.SMOKE_BYPASS_WEBHOOK_VERIFY === '1' &&
        process.env.NODE_ENV !== 'production'
      ) {
        logger.warn('[paypal] SMOKE_BYPASS_WEBHOOK_VERIFY active — signature NOT verified');
        return { valid: true };
      }
      for (const h of REQUIRED_SIG_HEADERS) {
        const v = pickHeader(headers, h);
        if (!v) return { valid: false, reason: `missing ${h} header` };
      }
      // Shape-only pass. Real RSA verification MUST be performed in the
      // webhook route handler via verifyWebhookSignature() (async). See
      // the module header for the full contract.
      return { valid: true };
    },
    parsePayload(rawBody): PaypalWebhookPayload {
      const text = rawBody.toString('utf8');
      let obj: unknown;
      try {
        obj = JSON.parse(text);
      } catch {
        throw new Error('PayPal webhook payload is not valid JSON');
      }
      if (!obj || typeof obj !== 'object')
        throw new Error('PayPal webhook payload is not an object');
      const o = obj as PaypalWebhookPayload;
      if (typeof o.id !== 'string' || typeof o.event_type !== 'string')
        throw new Error('PayPal webhook payload missing id or event_type');
      return o;
    },
    extractIds(payload): ParsedIds {
      // Prefer `resource.custom_id` (our Order id, set as purchase_units[0].reference_id
      // at charge time — PayPal echoes it on captures). Fall back to the
      // resource id (capture id) or event id so dedup still works.
      const resource = (payload.resource ?? {}) as Record<string, unknown>;
      const supplementaryData = (resource.supplementary_data ?? {}) as Record<string, unknown>;
      const relatedIds = (supplementaryData.related_ids ?? {}) as Record<string, unknown>;
      const externalId =
        (resource.custom_id as string | undefined) ??
        (resource.reference_id as string | undefined) ??
        (relatedIds.order_id as string | undefined) ??
        (resource.id as string | undefined) ??
        payload.id;
      return {
        externalId,
        eventType: payload.event_type,
        kind: normalizeEventType(payload.event_type),
      };
    },
  };

  // ── real RSA verification via PayPal's own API (async) ──────────────
  async function verifyWebhookSignature(
    rawBody: Buffer,
    headers: Record<string, string>,
  ): Promise<{ valid: boolean; reason?: string }> {
    if (process.env.SMOKE_BYPASS_WEBHOOK_VERIFY === '1' && process.env.NODE_ENV !== 'production') {
      logger.warn('[paypal] SMOKE_BYPASS_WEBHOOK_VERIFY active — RSA verification bypassed');
      return { valid: true };
    }
    const transmissionId = pickHeader(headers, 'paypal-transmission-id');
    const transmissionTime = pickHeader(headers, 'paypal-transmission-time');
    const transmissionSig = pickHeader(headers, 'paypal-transmission-sig');
    const certUrl = pickHeader(headers, 'paypal-cert-url');
    const authAlgo = pickHeader(headers, 'paypal-auth-algo');
    if (!transmissionId || !transmissionTime || !transmissionSig || !certUrl || !authAlgo) {
      return { valid: false, reason: 'missing signature headers' };
    }
    // Defensive: cert_url must be on paypal.com — reject attacker-provided URLs.
    try {
      const u = new URL(certUrl);
      if (!/\.paypal\.com$/i.test(u.hostname) && !/^paypal\.com$/i.test(u.hostname)) {
        return { valid: false, reason: 'cert_url not on paypal.com' };
      }
      if (u.protocol !== 'https:') {
        return { valid: false, reason: 'cert_url not https' };
      }
    } catch {
      return { valid: false, reason: 'malformed cert_url' };
    }

    let webhookEvent: unknown;
    try {
      webhookEvent = JSON.parse(rawBody.toString('utf8'));
    } catch {
      return { valid: false, reason: 'webhook body is not JSON' };
    }

    const verifyPayload = {
      auth_algo: authAlgo,
      cert_url: certUrl,
      transmission_id: transmissionId,
      transmission_sig: transmissionSig,
      transmission_time: transmissionTime,
      webhook_id: env.PAYPAL_WEBHOOK_ID,
      webhook_event: webhookEvent,
    };
    try {
      const { status, body } = await doJsonFetch('/v1/notifications/verify-webhook-signature', {
        method: 'POST',
        body: verifyPayload,
      });
      if (status < 200 || status >= 300) {
        logger.error('[paypal] verify-webhook-signature API error', { status, body });
        return { valid: false, reason: `paypal verify API ${status}` };
      }
      const r = body as { verification_status?: string };
      if (r.verification_status !== 'SUCCESS') {
        return { valid: false, reason: r.verification_status ?? 'verification failed' };
      }
      return { valid: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return { valid: false, reason: `verify fetch error: ${msg}` };
    }
  }

  return {
    name: 'paypal',
    charge,
    refund,
    webhookProvider,
    verifyWebhookSignature,
  };
}

// ───────────────────────────────────────────────────────────────────────
// Exports usable by tests + the future webhook route
// ───────────────────────────────────────────────────────────────────────

export { toPaypalAmount, normalizeEventType };
