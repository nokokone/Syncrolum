/**
 * V5 §F-S7 — thin wrapper around @vercel/functions `metric()`.
 *
 * `metric(name, value, attributes?)` emits a numeric observation that
 * appears in Vercel Observability. Each call is billed as one event
 * (Observability Plus: $1.20 / 1M events on Pro+Enterprise), so keep
 * cardinality low: a handful of names per domain and <10 attribute
 * values per key.
 *
 * Attribute keys must be strings; values are strings or numbers. Objects,
 * undefined/null entries are filtered out silently so a caller can spread
 * optional ids without a guard.
 *
 * Fail-safe: when the Vercel runtime is absent (local dev, CI, Vitest)
 * `metric()` is a no-op per @vercel/functions ≥3.9. We also swallow
 * synchronous errors to keep the business path never affected by a
 * telemetry hiccup.
 */
import 'server-only';
import { metric as vercelMetric } from '@vercel/functions';

export function emitMetric(
  name: string,
  value = 1,
  attributes?: Record<string, string | number | boolean | undefined | null>,
): void {
  try {
    // Vercel's metric() wants `Record<string, string>` for attributes.
    // Stringify numbers and booleans so we keep a single typed helper.
    const sanitized: Record<string, string> = {};
    if (attributes) {
      for (const [k, v] of Object.entries(attributes)) {
        if (v === undefined || v === null || v === '') continue;
        if (typeof v === 'boolean') sanitized[k] = v ? '1' : '0';
        else sanitized[k] = String(v);
      }
    }
    vercelMetric(name, value, sanitized);
  } catch {
    // Never let telemetry break a business path.
  }
}
