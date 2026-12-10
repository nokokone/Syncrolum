/**
 * frontend/src/lib/server/webhook/paypal.ts — mirrors webhook/stripe.ts.
 *
 * Re-exports the PayPal `WebhookProvider` with lazy env reads so tests can
 * `vi.stubEnv` and swap secrets between runs. PayPal requires an ASYNC RSA
 * signature verification (the signing cert is fetched per-event via the
 * `paypal-cert-url` header), which cannot fit `WebhookProvider.verifySignature`
 * (sync by contract — `handler.ts` is PROTECTED). The split:
 *
 *   - `paypalWebhookProvider.verifySignature` (sync, shape check only) —
 *     satisfies the factory. Ensures the 5 `paypal-*` headers are present
 *     and short-circuits for SMOKE_BYPASS_WEBHOOK_VERIFY.
 *   - `verifyPaypalWebhookSignature()` (async, real RSA via PayPal API) —
 *     the route handler calls it as the FIRST thing in each event handler,
 *     inside the Serializable tx. If invalid, the handler throws, the tx
 *     rolls back (incl. the WebhookLog row), and the factory returns 500
 *     so PayPal retries.
 *
 * This split is the ONLY way to honor both:
 *   1. `handler.ts` PROTECTED (sync verifySignature contract)
 *   2. PayPal's recommended verification path (round-trip API call)
 */
import 'server-only';
import type { WebhookProvider } from './handler';
import { createPaypalProvider, type PaypalWebhookPayload } from '../payments/paypal';

export type { PaypalWebhookPayload };

type PaypalHandle = ReturnType<typeof createPaypalProvider>;

let _handle: PaypalHandle | null = null;

/** Lazy-init — env reads happen at first call so `vi.stubEnv` works in tests. */
function getHandle(): PaypalHandle {
  if (_handle) return _handle;
  const clientId = process.env.PAYPAL_CLIENT_ID ?? '';
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET ?? '';
  const webhookId = process.env.PAYPAL_WEBHOOK_ID ?? '';
  if (!clientId || !clientSecret || !webhookId) {
    throw new Error('PayPal webhook provider not configured (env missing)');
  }
  const modeRaw = (process.env.PAYPAL_MODE ?? '').toLowerCase().trim();
  const mode: 'sandbox' | 'live' = modeRaw === 'live' ? 'live' : 'sandbox';
  _handle = createPaypalProvider({
    PAYPAL_CLIENT_ID: clientId,
    PAYPAL_CLIENT_SECRET: clientSecret,
    PAYPAL_WEBHOOK_ID: webhookId,
    PAYPAL_MODE: mode,
    ...(process.env.PAYPAL_API_URL ? { PAYPAL_API_URL: process.env.PAYPAL_API_URL } : {}),
  });
  return _handle;
}

export function getPaypalWebhookProvider(): WebhookProvider<PaypalWebhookPayload> {
  return getHandle().webhookProvider;
}

/** Convenience binding for the route file — sync shape-check only. */
export const paypalWebhookProvider: WebhookProvider<PaypalWebhookPayload> = {
  name: 'paypal',
  verifySignature: (raw, headers) => getPaypalWebhookProvider().verifySignature(raw, headers),
  parsePayload: (raw) => getPaypalWebhookProvider().parsePayload(raw),
  extractIds: (payload) => getPaypalWebhookProvider().extractIds(payload),
};

/**
 * Real RSA signature verification — ASYNC round-trip to PayPal's own
 * `/v1/notifications/verify-webhook-signature` endpoint. Call this from
 * inside each event handler (onPaid/onRefunded/onFailed), as the first
 * step, and throw if it returns `{ valid: false }` so the factory rolls
 * the WebhookLog row back and returns 500 (PayPal retries).
 */
export function verifyPaypalWebhookSignature(
  rawBody: Buffer,
  headers: Record<string, string>,
): Promise<{ valid: boolean; reason?: string }> {
  return getHandle().verifyWebhookSignature(rawBody, headers);
}

/** Test-only — clear the cached handle for `vi.stubEnv` reuse. */
export function __resetPaypalWebhookProvider(): void {
  _handle = null;
}
