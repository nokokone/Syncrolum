/**
 * frontend/src/lib/server/webhook/stripe.ts — mirrors webhook/saspay.ts.
 *
 * Re-exports the Stripe `WebhookProvider` with lazy env reads so tests can
 * `vi.stubEnv` and swap secrets between runs. The real HMAC code lives in
 * `payments/stripe.ts` (format `stripe-signature: t=<secs>,v1=<hex>`,
 * default 300s tolerance — Stripe's own `constructEvent` default).
 *
 * This module wires the generic `WebhookProvider<TPayload>` contract so
 * the Order-shaped `createWebhookHandler` factory can dispatch
 * onPaid/onRefunded/onFailed for Stripe events the same way it does for
 * Bictorys and Saspay. The agency-billing webhook at
 * `/api/webhooks/stripe/route.ts` is a separate concern and stays inline
 * because it processes subscription events (not Orders).
 */
import 'server-only';
import type { WebhookProvider } from './handler';
import { createStripeProvider, type StripeWebhookPayload } from '../payments/stripe';

export type { StripeWebhookPayload };

let _provider: WebhookProvider<StripeWebhookPayload> | null = null;

/** Lazy-init — env reads happen at first call so `vi.stubEnv` works in tests. */
export function getStripeWebhookProvider(): WebhookProvider<StripeWebhookPayload> {
  if (_provider) return _provider;
  const key = process.env.STRIPE_SECRET_KEY ?? '';
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET ?? '';
  if (!key || !webhookSecret) {
    throw new Error('Stripe webhook provider not configured (env missing)');
  }
  const toleranceRaw = Number(process.env.STRIPE_WEBHOOK_TOLERANCE_SECONDS ?? '');
  _provider = createStripeProvider({
    STRIPE_SECRET_KEY: key,
    STRIPE_WEBHOOK_SECRET: webhookSecret,
    ...(process.env.STRIPE_API_URL ? { STRIPE_API_URL: process.env.STRIPE_API_URL } : {}),
    ...(Number.isFinite(toleranceRaw) && toleranceRaw > 0
      ? { STRIPE_WEBHOOK_TOLERANCE_SECONDS: toleranceRaw }
      : {}),
  }).webhookProvider;
  return _provider;
}

/** Convenience binding for the route file. */
export const stripeWebhookProvider: WebhookProvider<StripeWebhookPayload> = {
  name: 'stripe',
  verifySignature: (raw, headers) => getStripeWebhookProvider().verifySignature(raw, headers),
  parsePayload: (raw) => getStripeWebhookProvider().parsePayload(raw),
  extractIds: (payload) => getStripeWebhookProvider().extractIds(payload),
};

/** Test-only — clear the cached provider for `vi.stubEnv` reuse. */
export function __resetStripeWebhookProvider(): void {
  _provider = null;
}
