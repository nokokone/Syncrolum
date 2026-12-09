/**
 * Stripe provider — charges (Checkout Sessions), refunds and webhook
 * signature verification. Follows the same PaymentProvider contract as
 * Bictorys and Saspay so the orders / withdrawals routes never depend
 * on a concrete adapter.
 *
 * Key differences from the two other providers this adapter hides:
 *
 *   1. ONE secret key per environment (`sk_live_*` or `sk_test_*`) sent
 *      via `Authorization: Bearer ...`. Stripe also has a publishable key
 *      for the browser but it never reaches this file.
 *   2. Bodies are `application/x-www-form-urlencoded` (Stripe's OG API
 *      convention), NOT JSON. The adapter encodes with URLSearchParams.
 *   3. Amounts are ALREADY in the smallest currency unit (cents for
 *      USD/EUR, XOF integer for FCFA since XOF has no decimals). This
 *      lines up 1:1 with our ChargeInput.amount invariant (CLAUDE.md),
 *      so no decimal-string gymnastics like the Saspay adapter needs.
 *   4. Idempotency-Key is set from `input.externalRef` on every POST —
 *      a network retry never creates a duplicate charge.
 *   5. Checkout flow: POST /v1/checkout/sessions returns a hosted `url`
 *      the customer visits. The session `id` is persisted as
 *      providerChargeId; the real PaymentIntent id is only known later
 *      via webhook (checkout.session.completed → payment_intent).
 *   6. Webhook signature: header `stripe-signature` carrying
 *      `t=<unix seconds>,v1=<hex HMAC-SHA256>` of `${t}.${rawBody}`.
 *      Default tolerance window = 300s to match Stripe's own reference
 *      implementation; mismatched units are the most common bug so the
 *      adapter's verifier asserts t is seconds.
 *   7. Refunds target the PaymentIntent id (not the session id), so the
 *      call-site is expected to have stored it from the webhook. When
 *      providerChargeId still looks like a Checkout Session (`cs_...`),
 *      the adapter returns a loud FAILED result instead of silently
 *      refunding the wrong object.
 *
 * Dev escape hatch: when `process.env.SMOKE_BYPASS_WEBHOOK_VERIFY === '1'`
 * and `NODE_ENV !== 'production'`, verifySignature returns valid (same
 * policy as the Bictorys and Saspay adapters, loud warning).
 */
import crypto from 'node:crypto';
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

export interface StripeEnv {
  /** Base URL — defaults to `https://api.stripe.com/v1`. */
  STRIPE_API_URL?: string;
  /** Secret key — `sk_live_...` or `sk_test_...`. */
  STRIPE_SECRET_KEY: string;
  /** Webhook signing secret — `whsec_...` from the Stripe dashboard. */
  STRIPE_WEBHOOK_SECRET: string;
  /** Replay tolerance window in seconds. Defaults to 300 (Stripe's own default). */
  STRIPE_WEBHOOK_TOLERANCE_SECONDS?: number;
}

// ───────────────────────────────────────────────────────────────────────
// Webhook payload — loose on purpose (Stripe event envelope is stable
// across event types; `data.object` shape varies per event).
// ───────────────────────────────────────────────────────────────────────

export interface StripeWebhookPayload {
  id: string;
  type: string;
  data: {
    object: Record<string, unknown>;
  };
  [key: string]: unknown;
}

// ───────────────────────────────────────────────────────────────────────
// Internal constants
// ───────────────────────────────────────────────────────────────────────

const DEFAULT_BASE_URL = 'https://api.stripe.com/v1';
const DEFAULT_TOLERANCE_SECONDS = 300;
const HTTP_TIMEOUT_MS = 20_000;

// ───────────────────────────────────────────────────────────────────────
// Internal helpers
// ───────────────────────────────────────────────────────────────────────

/**
 * Stripe's event types to our normalized WebhookEventType. Mirrors the
 * mapping Bictorys and Saspay use so the webhook handler stays provider-
 * agnostic.
 */
function normalizeEventType(stripeType: string): WebhookEventType {
  if (
    stripeType === 'checkout.session.completed' ||
    stripeType === 'payment_intent.succeeded' ||
    stripeType === 'charge.succeeded'
  ) {
    return 'paid';
  }
  if (stripeType === 'charge.refunded' || stripeType === 'refund.created') {
    return 'refunded';
  }
  if (
    stripeType === 'payment_intent.payment_failed' ||
    stripeType === 'charge.failed' ||
    stripeType === 'checkout.session.expired'
  ) {
    return 'failed';
  }
  return 'other';
}

/**
 * Parse Stripe's `stripe-signature` header value — `t=<secs>,v1=<hex>`.
 * Returns null when malformed (caller rejects as invalid, no throw).
 */
function parseStripeSignatureHeader(header: string): { t: number; v1: string[] } | null {
  const parts = header.split(',').map((p) => p.trim());
  let t: number | null = null;
  const v1: string[] = [];
  for (const p of parts) {
    const eq = p.indexOf('=');
    if (eq < 0) continue;
    const key = p.slice(0, eq);
    const value = p.slice(eq + 1);
    if (key === 't') {
      const n = Number(value);
      if (Number.isFinite(n) && n > 0) t = Math.floor(n);
    } else if (key === 'v1') {
      v1.push(value);
    }
  }
  if (t === null || v1.length === 0) return null;
  return { t, v1 };
}

/** Timing-safe hex comparison. */
function constantTimeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

/**
 * URLSearchParams encodes a flat object with scalars. We never nest here;
 * Stripe's deeper form keys use bracket syntax, but Checkout Session,
 * Refund and PaymentIntent create calls only need a flat body with a few
 * line_items[0][price_data][...] style keys that the call-site passes in
 * verbatim as strings.
 */
function encodeForm(params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined) continue;
    sp.set(k, String(v));
  }
  return sp.toString();
}

// ───────────────────────────────────────────────────────────────────────
// Factory
// ───────────────────────────────────────────────────────────────────────

export interface StripeProviderHandle extends PaymentProvider {
  /** Webhook provider ready for `createWebhookHandler`. */
  webhookProvider: WebhookProvider<StripeWebhookPayload>;
}

export function createStripeProvider(env: StripeEnv): StripeProviderHandle {
  if (!env.STRIPE_SECRET_KEY)
    throw new Error('createStripeProvider: STRIPE_SECRET_KEY is required');
  if (!env.STRIPE_WEBHOOK_SECRET)
    throw new Error('createStripeProvider: STRIPE_WEBHOOK_SECRET is required');

  const baseUrl = (env.STRIPE_API_URL ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
  const tolerance = env.STRIPE_WEBHOOK_TOLERANCE_SECONDS ?? DEFAULT_TOLERANCE_SECONDS;

  async function doFetch(
    path: string,
    init: { method: string; body?: string; idempotencyKey?: string },
  ): Promise<{ status: number; body: unknown; raw: string }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), HTTP_TIMEOUT_MS);
    const url = `${baseUrl}${path}`;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    };
    if (init.idempotencyKey) {
      headers['Idempotency-Key'] = init.idempotencyKey;
    }
    const requestInit: RequestInit = {
      method: init.method,
      headers,
      signal: controller.signal,
    };
    if (init.body !== undefined) requestInit.body = init.body;
    let res: Response;
    try {
      res = await fetch(url, requestInit);
    } catch (err) {
      clearTimeout(timer);
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Stripe network error (${init.method} ${path}): ${msg}`);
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

  // ── charge (Checkout Session) ───────────────────────────────────────
  async function charge(input: ChargeInput): Promise<ChargeResult> {
    const description = (input.metadata?.description as string | undefined) ?? 'Payment';
    const body = encodeForm({
      mode: 'payment',
      success_url: input.successUrl,
      cancel_url: input.failureUrl,
      client_reference_id: input.externalRef,
      customer_email: input.customer.email ?? undefined,
      'line_items[0][quantity]': 1,
      'line_items[0][price_data][currency]': input.currency.toLowerCase(),
      'line_items[0][price_data][unit_amount]': input.amount,
      'line_items[0][price_data][product_data][name]': description,
    });

    const { status, body: resp } = await doFetch('/checkout/sessions', {
      method: 'POST',
      body,
      idempotencyKey: input.externalRef,
    });
    if (status < 200 || status >= 300) {
      logger.error('[stripe] charge failed', { status, resp });
      throw new Error(
        `Stripe charge failed (${status}): ${
          (resp as { error?: { message?: string } } | undefined)?.error?.message ?? 'unknown error'
        }`,
      );
    }
    const session = resp as {
      id?: string;
      url?: string | null;
      status?: string;
    };
    if (!session.id || !session.url) {
      throw new Error('Stripe charge response missing session id or url');
    }
    return {
      providerChargeId: session.id,
      paymentUrl: session.url,
      status: 'PENDING',
    };
  }

  // ── refund (PaymentIntent id required) ──────────────────────────────
  async function refund(input: RefundInput): Promise<RefundResult> {
    // Stripe requires a PaymentIntent id (pi_*) or Charge id (ch_*). A
    // Checkout Session id (cs_*) must have been swapped by the caller
    // via the webhook flow; refuse loudly otherwise to avoid silently
    // acting on the wrong object.
    if (input.providerChargeId.startsWith('cs_')) {
      logger.error(
        '[stripe] refund called with Checkout Session id — expected PaymentIntent (pi_...) or Charge (ch_...)',
        { providerChargeId: input.providerChargeId },
      );
      return {
        providerRefundId: '',
        status: 'FAILED',
      };
    }
    const body = encodeForm({
      payment_intent: input.providerChargeId.startsWith('pi_') ? input.providerChargeId : undefined,
      charge: input.providerChargeId.startsWith('ch_') ? input.providerChargeId : undefined,
      amount: input.amount,
    });
    const { status, body: resp } = await doFetch('/refunds', {
      method: 'POST',
      body,
      idempotencyKey: `refund:${input.providerChargeId}:${input.amount ?? 'full'}`,
    });
    if (status < 200 || status >= 300) {
      logger.error('[stripe] refund failed', { status, resp });
      return { providerRefundId: '', status: 'FAILED' };
    }
    const r = resp as { id?: string; status?: string };
    return {
      providerRefundId: r.id ?? '',
      status: r.status === 'succeeded' ? 'COMPLETED' : 'PENDING',
    };
  }

  // ── webhookProvider ─────────────────────────────────────────────────
  const webhookProvider: WebhookProvider<StripeWebhookPayload> = {
    name: 'stripe',
    verifySignature(rawBody, headers): { valid: boolean; reason?: string } {
      if (
        process.env.SMOKE_BYPASS_WEBHOOK_VERIFY === '1' &&
        process.env.NODE_ENV !== 'production'
      ) {
        logger.warn('[stripe] SMOKE_BYPASS_WEBHOOK_VERIFY active — signature NOT verified');
        return { valid: true };
      }
      const sigHeader = headers['stripe-signature'] ?? headers['Stripe-Signature'];
      if (!sigHeader) return { valid: false, reason: 'missing stripe-signature header' };
      const parsed = parseStripeSignatureHeader(sigHeader);
      if (!parsed) return { valid: false, reason: 'malformed stripe-signature header' };

      const nowSec = Math.floor(Date.now() / 1000);
      if (Math.abs(nowSec - parsed.t) > tolerance) {
        return { valid: false, reason: `timestamp outside ${tolerance}s tolerance` };
      }
      const payload = `${parsed.t}.${rawBody.toString('utf8')}`;
      const expected = crypto
        .createHmac('sha256', env.STRIPE_WEBHOOK_SECRET)
        .update(payload)
        .digest('hex');
      const matched = parsed.v1.some((v1) => constantTimeHexEqual(v1, expected));
      if (!matched) return { valid: false, reason: 'signature mismatch' };
      return { valid: true };
    },
    parsePayload(rawBody): StripeWebhookPayload {
      const text = rawBody.toString('utf8');
      let obj: unknown;
      try {
        obj = JSON.parse(text);
      } catch {
        throw new Error('Stripe webhook payload is not valid JSON');
      }
      if (!obj || typeof obj !== 'object')
        throw new Error('Stripe webhook payload is not an object');
      const o = obj as StripeWebhookPayload;
      if (typeof o.id !== 'string' || typeof o.type !== 'string')
        throw new Error('Stripe webhook payload missing id or type');
      return o;
    },
    extractIds(payload): ParsedIds {
      const data = payload.data?.object as Record<string, unknown> | undefined;
      // Prefer client_reference_id (our externalRef, set on checkout
      // session create). Fall back to the Stripe object id so dedup
      // still works on events that don't carry our reference.
      const externalId =
        (data?.client_reference_id as string | undefined) ??
        (data?.payment_intent as string | undefined) ??
        (data?.id as string | undefined) ??
        payload.id;
      return {
        externalId,
        eventType: payload.type,
        kind: normalizeEventType(payload.type),
      };
    },
  };

  return {
    name: 'stripe',
    charge,
    refund,
    webhookProvider,
  };
}
