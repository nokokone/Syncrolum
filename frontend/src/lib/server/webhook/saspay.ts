/**
 * frontend/src/lib/server/webhook/saspay.ts — mirrors webhook/bictorys.ts.
 *
 * Re-exports the Saspay `WebhookProvider` with lazy env reads so tests
 * can `vi.stubEnv` and swap secrets between runs. The real HMAC code
 * lives in `payments/saspay.ts` — see §Webhook of .planning/SASPAY_BRIEF.md
 * for the signature scheme (`HMAC-SHA256(${ts}.${body})`, 300s window).
 */
import 'server-only';
import type { WebhookProvider } from './handler';
import { createSaspayProvider, type SaspayWebhookPayload } from '../payments/saspay';

export type { SaspayWebhookPayload };

let _provider: WebhookProvider<SaspayWebhookPayload> | null = null;

/** Lazy-init — env reads happen at first call so `vi.stubEnv` works in tests. */
export function getSaspayWebhookProvider(): WebhookProvider<SaspayWebhookPayload> {
  if (_provider) return _provider;
  const env = {
    SASPAY_API_URL: process.env.SASPAY_API_URL ?? '',
    SASPAY_API_KEY: process.env.SASPAY_API_KEY ?? '',
    SASPAY_WEBHOOK_SECRET: process.env.SASPAY_WEBHOOK_SECRET ?? '',
  };
  if (!env.SASPAY_API_URL || !env.SASPAY_API_KEY || !env.SASPAY_WEBHOOK_SECRET) {
    throw new Error('Saspay webhook provider not configured (env missing)');
  }
  _provider = createSaspayProvider(env).webhookProvider;
  return _provider;
}

/** Convenience binding for the route file. */
export const saspayWebhookProvider: WebhookProvider<SaspayWebhookPayload> = {
  name: 'saspay',
  verifySignature: (raw, headers) => getSaspayWebhookProvider().verifySignature(raw, headers),
  parsePayload: (raw) => getSaspayWebhookProvider().parsePayload(raw),
  extractIds: (payload) => getSaspayWebhookProvider().extractIds(payload),
};

/** Test-only — clear the cached provider for `vi.stubEnv` reuse. */
export function __resetSaspayWebhookProvider(): void {
  _provider = null;
}
