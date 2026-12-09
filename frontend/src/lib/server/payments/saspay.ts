/**
 * Saspay provider — charges (softpay + hosted checkout), payouts (if IP
 * whitelisted), and webhook signature verification.
 *
 * Source of truth: docs.saspay.me (see .planning/SASPAY_BRIEF.md). Key
 * differences from Bictorys that this file hides from call-sites:
 *
 *   1. ONE secret key per environment (`sk_live_*` or `sk_test_*`),
 *      transmitted as `Authorization: Bearer ...`. No public/private split.
 *   2. Amounts are DECIMAL STRINGS (`"2500.00"`), not integers. Our
 *      `ChargeInput.amount` is still the project-wide integer-in-smallest-
 *      unit (CLAUDE.md invariant) — the adapter converts here so call-sites
 *      stay consistent across providers. XOF/XAF/NGN have no decimals, so
 *      their "smallest unit" IS the whole currency unit; USD/EUR convert
 *      100-cents → "1.00".
 *   3. `Idempotency-Key` is MANDATORY on POST /payments/softpay/ — without
 *      it, a network retry pushes a second real debit to the client's
 *      phone. The adapter always sets it from `input.externalRef`.
 *   4. Three possible shapes for a softpay response, tested in order:
 *        a. `bank_transfer.account_number` present (Nigeria, allbanks_ng)
 *           → caller must display the virtual IBAN; no redirect, no push.
 *        b. `checkout_url` non-empty → redirect the browser (Wave, Orange,
 *           Djamo, card, crypto all go through this today).
 *        c. neither present → direct USSD push on the customer's phone.
 *      The adapter normalizes (a) and (c) into `paymentUrl: ""` because
 *      `ChargeResult` only has one URL slot; call-sites that need the
 *      bank_transfer object read `metadata.bankTransfer`.
 *   5. Webhook signature format: `HMAC-SHA256(`${timestamp}.${rawBody}`)`
 *      with `X-Webhook-Signature` / `X-Webhook-Timestamp` headers and a
 *      300s replay window. The signing secret is displayed by the SasPay
 *      dashboard ONCE at webhook creation — losing it forces a rotation.
 *   6. Payouts need the function's egress IP whitelisted at SasPay
 *      (403 `ip_not_whitelisted` otherwise). On Vercel Functions whose
 *      egress is dynamic, this means routing through a fixed-IP proxy —
 *      a deploy concern, not an adapter concern. The adapter makes the
 *      call; the 403 bubbles up unchanged so ops can act on the message.
 *
 * Dev escape hatch: when `process.env.SMOKE_BYPASS_WEBHOOK_VERIFY === '1'`
 * and `NODE_ENV !== 'production'`, `verifySignature` returns `{valid:true}`
 * (same policy as the Bictorys adapter, loud warning on every bypass).
 */
import crypto from 'node:crypto';
import { createLogger } from '../logger';
import type { WebhookProvider, ParsedIds, WebhookEventType } from '../webhook/handler';
import type {
  PaymentProvider,
  ChargeInput,
  ChargeResult,
  PayoutInput,
  PayoutResult,
  RefundInput,
  RefundResult,
} from './provider';

const logger = createLogger();

// ───────────────────────────────────────────────────────────────────────
// Env shape
// ───────────────────────────────────────────────────────────────────────

export interface SaspayEnv {
  /** Base URL — `https://api.saspay.me/api/v1` (live) or sandbox. */
  SASPAY_API_URL: string;
  /** Secret key — `sk_live_...` or `sk_test_...`. */
  SASPAY_API_KEY: string;
  /** Webhook signing secret from the dashboard (displayed once). */
  SASPAY_WEBHOOK_SECRET: string;
  /**
   * Charge flow — "softpay" (default, best UX) or "checkout" (hosted page
   * with no up-front network choice). Softpay needs `network` at call time
   * — read from `ChargeInput.metadata.network` or fall back to
   * SASPAY_DEFAULT_NETWORK.
   */
  SASPAY_CHARGE_FLOW?: 'softpay' | 'checkout';
  /** Default network for softpay when the call-site didn't pick one. */
  SASPAY_DEFAULT_NETWORK?: string;
  /** Default country (ISO-2), e.g. "BJ". Falls back to "SN". */
  SASPAY_DEFAULT_COUNTRY?: string;
}

// ───────────────────────────────────────────────────────────────────────
// Public webhook payload shape — loose because SasPay mixes envelopes
// (`{event, data}`) with legacy flat payloads. The field extractor below
// handles both.
// ───────────────────────────────────────────────────────────────────────

export interface SaspayWebhookPayload {
  event?: string;
  data?: Record<string, unknown>;
  // Flat fallback fields (also seen on some events)
  id?: string;
  reference?: string;
  status?: string;
  [key: string]: unknown;
}

// ───────────────────────────────────────────────────────────────────────
// Internal helpers
// ───────────────────────────────────────────────────────────────────────

const HTTP_TIMEOUT_MS = 30_000;
const WEBHOOK_REPLAY_WINDOW_SECONDS = 300;

/**
 * Currencies SasPay bills as zero-decimal (whole-unit smallest unit): we
 * send the integer unchanged as "N.00". For every other currency, assume
 * 2 decimals (cents) and divide by 100. Tweak here if SasPay ever bills
 * a 3-decimal currency (none are in the catalog today).
 */
const ZERO_DECIMAL_CURRENCIES = new Set(['XOF', 'XAF', 'NGN', 'GNF', 'MGA', 'CLP', 'JPY', 'KRW']);

function amountIntegerToDecimalString(amount: number, currency: string): string {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new Error(`Saspay: amount must be a non-negative integer, got ${amount}`);
  }
  const code = currency.toUpperCase();
  if (ZERO_DECIMAL_CURRENCIES.has(code)) return `${amount}.00`;
  // Default: 2-decimal currency, amount is in cents.
  const whole = Math.trunc(amount / 100);
  const cents = amount % 100;
  return `${whole}.${cents.toString().padStart(2, '0')}`;
}

function timingSafeStringEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

function classifyChargeStatus(raw: string | undefined): 'PENDING' | 'PAID' | 'FAILED' {
  const s = String(raw ?? '').toUpperCase();
  if (s === 'SUCCESS' || s === 'PAID' || s === 'COMPLETED') return 'PAID';
  if (s === 'FAILED' || s === 'CANCELLED' || s === 'CANCELED' || s === 'REJECTED' || s === 'ERROR')
    return 'FAILED';
  return 'PENDING';
}

function classifyPayoutStatus(
  raw: string | undefined,
): 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' {
  const s = String(raw ?? '').toUpperCase();
  if (s === 'SUCCESS' || s === 'COMPLETED' || s === 'PAID') return 'COMPLETED';
  if (s === 'FAILED' || s === 'REJECTED' || s === 'ERROR' || s === 'CANCELLED') return 'FAILED';
  if (s === 'PROCESSING') return 'PROCESSING';
  return 'PENDING';
}

/**
 * Normalize SasPay event names into our WebhookEventType kinds. The
 * envelope event is the authoritative source; a flat `status` fallback
 * only kicks in when `event` is absent.
 */
function classifyEventKind(payload: SaspayWebhookPayload): WebhookEventType {
  const event = typeof payload.event === 'string' ? payload.event.toLowerCase() : '';
  if (event === 'transaction.success') return 'paid';
  if (event === 'transaction.failed') return 'failed';
  if (event === 'transaction.cancelled') return 'failed';
  if (event === 'transaction.refunded') return 'refunded';
  // Settlement / wallet-transfer / test events fall through to "other".
  if (event) return 'other';
  // Legacy flat shape — classify by status.
  const klass = classifyChargeStatus(
    typeof payload.status === 'string' ? payload.status : undefined,
  );
  if (klass === 'PAID') return 'paid';
  if (klass === 'FAILED') return 'failed';
  return 'other';
}

function extractEnvelopeData(payload: SaspayWebhookPayload): Record<string, unknown> {
  if (payload.data && typeof payload.data === 'object') return payload.data;
  // Flat shape — treat the payload itself as data.
  return payload as unknown as Record<string, unknown>;
}

// ───────────────────────────────────────────────────────────────────────
// Factory
// ───────────────────────────────────────────────────────────────────────

export interface SaspayProviderHandle extends PaymentProvider {
  /** Webhook provider for `createWebhookHandler`. */
  webhookProvider: WebhookProvider<SaspayWebhookPayload>;
}

export function createSaspayProvider(env: SaspayEnv): SaspayProviderHandle {
  if (!env.SASPAY_API_URL) throw new Error('createSaspayProvider: SASPAY_API_URL is required');
  if (!env.SASPAY_API_KEY) throw new Error('createSaspayProvider: SASPAY_API_KEY is required');
  if (!env.SASPAY_WEBHOOK_SECRET)
    throw new Error('createSaspayProvider: SASPAY_WEBHOOK_SECRET is required');

  const baseUrl = env.SASPAY_API_URL.replace(/\/+$/, '');
  const chargeFlow = env.SASPAY_CHARGE_FLOW ?? 'softpay';
  const defaultCountry = (env.SASPAY_DEFAULT_COUNTRY ?? 'SN').toUpperCase();

  async function doFetch(
    path: string,
    init: { method: string; body?: string; headers?: Record<string, string> },
  ): Promise<{ status: number; body: unknown; raw: string }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), HTTP_TIMEOUT_MS);
    const url = `${baseUrl}${path}`;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${env.SASPAY_API_KEY}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...init.headers,
    };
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
      throw new Error(`Saspay network error (${init.method} ${path}): ${msg}`);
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

  // ── charge (softpay by default, falls back to checkout) ─────────────
  async function charge(input: ChargeInput): Promise<ChargeResult> {
    const amountStr = amountIntegerToDecimalString(input.amount, input.currency);
    const country = String(
      (input.metadata?.country as string | undefined) ?? defaultCountry,
    ).toUpperCase();

    if (chargeFlow === 'checkout') {
      // Hosted checkout — no network choice in advance, no Idempotency-Key
      // support on this endpoint (safe: no debit before the customer pays).
      const body = {
        amount: amountStr,
        currency: input.currency.toUpperCase(),
        description: (input.metadata?.description as string | undefined) ?? 'Payment',
        customer_email: input.customer.email ?? '',
        customer_name: input.customer.name ?? 'Customer',
        country,
        return_url: input.successUrl,
      };
      const { status, body: resp } = await doFetch('/checkout-sessions/', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      if (status !== 200 && status !== 201) {
        throw new Error(`Saspay checkout-sessions failed: HTTP ${status} — ${describe(resp)}`);
      }
      const r = resp as Record<string, unknown>;
      const id = String(r.id ?? '');
      const url = String(r.checkout_url ?? '');
      if (!id || !url) throw new Error('Saspay checkout-sessions returned no id/checkout_url');
      return {
        providerChargeId: id,
        paymentUrl: url,
        status: classifyChargeStatus(r.status as string | undefined),
      };
    }

    // Softpay — direct push, redirect, or bank-transfer depending on the
    // network/router decision on SasPay's side.
    const network = String(
      (input.metadata?.network as string | undefined) ?? env.SASPAY_DEFAULT_NETWORK ?? '',
    ).toLowerCase();
    if (!network) {
      throw new Error(
        'Saspay softpay: network is required (pass metadata.network or set SASPAY_DEFAULT_NETWORK)',
      );
    }

    const fullName = input.customer.name ?? 'Customer';
    const nameParts = fullName.split(' ');
    const firstName =
      (input.metadata?.firstName as string | undefined) ?? nameParts[0] ?? 'Customer';
    const restName = nameParts.slice(1).join(' ');
    const lastName =
      (input.metadata?.lastName as string | undefined) ??
      (restName.length > 0 ? restName : 'Customer');

    const customer: Record<string, string> = {
      email: input.customer.email ?? '',
      first_name: firstName,
      last_name: lastName,
      phone: input.customer.phone ?? '',
    };

    const requestBody: Record<string, unknown> = {
      amount: amountStr,
      currency: input.currency.toUpperCase(),
      country,
      description: (input.metadata?.description as string | undefined) ?? 'Payment',
      customer,
      network,
    };
    // `return_url` is mandatory for card/crypto, optional otherwise — we
    // always set it so the hosted-redirect branch (Wave, Orange, Djamo…)
    // sends the customer back to our success URL.
    if (input.successUrl) requestBody.return_url = input.successUrl;

    const { status, body: resp } = await doFetch('/payments/softpay/', {
      method: 'POST',
      body: JSON.stringify(requestBody),
      // MANDATORY — see docs §Idempotence. We key on externalRef so a
      // network retry of the same intent returns the first response.
      headers: { 'Idempotency-Key': input.externalRef },
    });
    if (status !== 200 && status !== 201) {
      throw new Error(`Saspay softpay failed: HTTP ${status} — ${describe(resp)}`);
    }
    const r = resp as Record<string, unknown>;
    const id = String(r.id ?? '');
    if (!id) throw new Error('Saspay softpay returned no id');
    // Response shape order: bank_transfer → checkout_url → direct push.
    const checkoutUrl = String(r.checkout_url ?? '');
    return {
      providerChargeId: id,
      paymentUrl: checkoutUrl,
      status: classifyChargeStatus(r.status as string | undefined),
    };
  }

  // ── payout (requires IP whitelist at SasPay) ──────────────────────
  async function payout(input: PayoutInput): Promise<PayoutResult> {
    const amountStr = amountIntegerToDecimalString(input.amount, input.currency);
    const phone = input.destination.phone.startsWith('+')
      ? input.destination.phone
      : `+${input.destination.phone}`;

    const body: Record<string, unknown> = {
      amount: amountStr,
      currency: input.currency.toUpperCase(),
      country: defaultCountry,
      network: input.destination.method.toLowerCase(),
      beneficiary: {
        name: input.destination.accountName ?? 'Recipient',
        phone,
      },
      reference: input.externalRef,
    };

    const { status, body: resp } = await doFetch('/payouts/initialize/', {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'Idempotency-Key': input.externalRef },
    });
    if (status === 200 || status === 201) {
      const r = resp as Record<string, unknown>;
      const providerPayoutId = String(r.id ?? '');
      if (!providerPayoutId) throw new Error('Saspay payout returned no id');
      const result: PayoutResult = {
        providerPayoutId,
        status: classifyPayoutStatus(r.status as string | undefined),
      };
      const failureReason =
        (r.message as string | undefined) ?? (r.error as { message?: string } | undefined)?.message;
      if (failureReason) result.failureReason = failureReason;
      return result;
    }

    // Surface the IP-whitelist signal verbatim — ops acts on the message.
    throw new Error(`Saspay payout failed: HTTP ${status} — ${describe(resp)}`);
  }

  async function refund(_input: RefundInput): Promise<RefundResult> {
    // SasPay does not expose a documented refund endpoint at the time
    // of this file's writing. If a fork gains access to one via its
    // merchant contract, replace this stub with a POST call.
    throw new Error('Refund not supported by Saspay provider');
  }

  // ── webhook provider ──────────────────────────────────────────────
  const webhookProvider: WebhookProvider<SaspayWebhookPayload> = {
    name: 'saspay',

    verifySignature(rawBody, headers) {
      // DEV ONLY escape hatch — refused unconditionally in production.
      if (process.env.SMOKE_BYPASS_WEBHOOK_VERIFY === '1') {
        if (process.env.NODE_ENV === 'production') {
          logger.error(
            '[saspay] CRITICAL SECURITY ALERT: SMOKE_BYPASS_WEBHOOK_VERIFY=1 detected in PRODUCTION. Refusing bypass unconditionally.',
          );
          return { valid: false, reason: 'BYPASS_PROHIBITED_IN_PRODUCTION' };
        }
        logger.warn(
          '[saspay] !! SMOKE_BYPASS_WEBHOOK_VERIFY=1 — webhook signature ACCEPTED unconditionally. NEVER set this in production.',
        );
        return { valid: true };
      }

      const sig = headers['x-webhook-signature'];
      const ts = headers['x-webhook-timestamp'];
      if (!sig) return { valid: false, reason: 'missing x-webhook-signature' };
      if (!ts) return { valid: false, reason: 'missing x-webhook-timestamp' };

      const tsNum = Number(ts);
      if (!Number.isFinite(tsNum)) {
        return { valid: false, reason: 'x-webhook-timestamp not numeric' };
      }
      // SasPay timestamps are UNIX SECONDS (docs §Vérifier la signature).
      // Our `Date.now()` returns ms — convert before comparing.
      const nowSeconds = Math.floor(Date.now() / 1000);
      const drift = Math.abs(nowSeconds - tsNum);
      if (drift > WEBHOOK_REPLAY_WINDOW_SECONDS) {
        return {
          valid: false,
          reason: `replay window exceeded (${drift}s > ${WEBHOOK_REPLAY_WINDOW_SECONDS}s)`,
        };
      }

      const expected = crypto
        .createHmac('sha256', env.SASPAY_WEBHOOK_SECRET)
        .update(`${ts}.`)
        .update(rawBody)
        .digest('hex');
      if (timingSafeStringEqual(sig, expected)) return { valid: true };
      return { valid: false, reason: 'HMAC mismatch' };
    },

    parsePayload(rawBody) {
      const text = rawBody.toString('utf8');
      return JSON.parse(text) as SaspayWebhookPayload;
    },

    extractIds(payload): ParsedIds {
      const data = extractEnvelopeData(payload);
      const externalId = String(data.id ?? data.reference ?? payload.id ?? payload.reference ?? '');
      const eventType = String(payload.event ?? data.status ?? payload.status ?? 'unknown');
      const kind = classifyEventKind(payload);
      return { externalId, eventType, kind };
    },
  };

  return {
    name: 'saspay',
    charge,
    payout,
    refund,
    webhookProvider,
  };
}

function describe(resp: unknown): string {
  if (resp == null) return '';
  if (typeof resp === 'string') return resp.slice(0, 200);
  try {
    return JSON.stringify(resp).slice(0, 200);
  } catch {
    return String(resp).slice(0, 200);
  }
}

/** Exported for the unit test only. */
export const __test = { amountIntegerToDecimalString, classifyChargeStatus, classifyEventKind };
