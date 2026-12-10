// Lazy-initialized PaymentProvider singleton + module-level CircuitBreaker.
//
// V5.5 §Saspay rollout — this module now routes between two providers
// selected by `process.env.PAYMENT_PROVIDER`:
//
//   - `bictorys` (default, legacy) — Wave / Orange Money / Free Money
//     via api.bictorys.com. Kept wired for backward-compat.
//   - `saspay` (v1 target per .planning/SASPAY_BRIEF.md) — Mobile Money
//     + card + crypto via api.saspay.me.
//
// Why lazy?
//   Each factory throws synchronously if its env is missing. Calling a
//   factory at module top-level would crash the route-module on import,
//   so every POST /api/orders would return 500 with no useful error.
//   `getProvider()` instead constructs on first call, caches the handle,
//   and throws `PaymentProviderUnconfiguredError` (503 at the route) if
//   env is missing. The cache key is tied to the active provider so a
//   test can `vi.stubEnv('PAYMENT_PROVIDER', 'saspay')` and get a fresh
//   handle on the next call (via __resetProviderSingleton).
//
// Why a single shared CircuitBreaker, still?
//   Breaker state is per-remote. We rename the breaker when the active
//   provider changes so Redis state does NOT bleed from `bictorys.charge`
//   to `saspay.charge`. The thresholds stay identical (D-PAY-02).
//
// Breaker name discipline:
//   - `bictorys.charge` — when PAYMENT_PROVIDER=bictorys (default).
//   - `saspay.charge`   — when PAYMENT_PROVIDER=saspay.
//   The RedisCircuitBreaker keys off this name; two different names mean
//   two independent counter sets in Redis. The counts on the old name
//   stay in Redis after the switch (they expire naturally via
//   `windowMs`). No manual clean-up needed.
//
// CircuitBreakerOptions: `cooldownMs` (verified against circuit-breaker.ts
// line 27). Earlier docs sometimes said `openMs`; the actual option is
// `cooldownMs`.
import 'server-only';
import {
  createBictorysProvider,
  type BictorysProviderHandle,
} from '@/lib/server/payments/bictorys';
import { createSaspayProvider, type SaspayProviderHandle } from '@/lib/server/payments/saspay';
import { createStripeProvider, type StripeProviderHandle } from '@/lib/server/payments/stripe';
import { createPaypalProvider, type PaypalProviderHandle } from '@/lib/server/payments/paypal';
import { RedisCircuitBreaker } from '@/lib/server/payments/circuit-breaker-redis';
import { redis } from '@/lib/server/redis';

/**
 * Thrown by `getProvider()` when the active provider's env is missing
 * or empty. Callers (orders route, public checkout…) should catch
 * `instanceof` and return 503 PAYMENT_PROVIDER_UNCONFIGURED.
 */
export class PaymentProviderUnconfiguredError extends Error {
  constructor(message?: string) {
    super(
      message ?? 'Payment provider not configured (missing env for the active PAYMENT_PROVIDER)',
    );
    this.name = 'PaymentProviderUnconfiguredError';
  }
}

export type ActivePaymentProvider =
  | BictorysProviderHandle
  | SaspayProviderHandle
  | StripeProviderHandle
  | PaypalProviderHandle;

type ProviderKind = 'bictorys' | 'saspay' | 'stripe' | 'paypal';

function resolveActiveKind(): ProviderKind {
  const raw = (process.env.PAYMENT_PROVIDER ?? 'bictorys').toLowerCase().trim();
  if (raw === 'saspay') return 'saspay';
  if (raw === 'stripe') return 'stripe';
  if (raw === 'paypal') return 'paypal';
  // Default + any unrecognized value fall back to bictorys — the legacy
  // provider that ships pre-configured. Unrecognized values are silent
  // here on purpose: logging on every `getProvider()` call would be
  // spammy, and the CI-level env-shape tripwire is the right place to
  // enforce typo detection.
  return 'bictorys';
}

let _provider: ActivePaymentProvider | null = null;
let _cachedKind: ProviderKind | null = null;

/**
 * Lazy-init singleton accessor. First call reads `process.env`, picks a
 * provider from PAYMENT_PROVIDER (default `bictorys`), constructs it,
 * and caches the handle until `__resetProviderSingleton()` is called or
 * the active kind changes.
 */
export function getProvider(): ActivePaymentProvider {
  const kind = resolveActiveKind();
  if (_provider && _cachedKind === kind) return _provider;

  if (kind === 'paypal') {
    const clientId = process.env.PAYPAL_CLIENT_ID ?? '';
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET ?? '';
    const webhookId = process.env.PAYPAL_WEBHOOK_ID ?? '';
    if (!clientId || !clientSecret || !webhookId) {
      throw new PaymentProviderUnconfiguredError(
        'PayPal not configured (PAYPAL_CLIENT_ID/_CLIENT_SECRET/_WEBHOOK_ID missing or empty)',
      );
    }
    const modeRaw = (process.env.PAYPAL_MODE ?? '').toLowerCase().trim();
    const mode: 'sandbox' | 'live' = modeRaw === 'live' ? 'live' : 'sandbox';
    _provider = createPaypalProvider({
      PAYPAL_CLIENT_ID: clientId,
      PAYPAL_CLIENT_SECRET: clientSecret,
      PAYPAL_WEBHOOK_ID: webhookId,
      PAYPAL_MODE: mode,
      ...(process.env.PAYPAL_API_URL ? { PAYPAL_API_URL: process.env.PAYPAL_API_URL } : {}),
    });
    _cachedKind = 'paypal';
    return _provider;
  }

  if (kind === 'stripe') {
    const key = process.env.STRIPE_SECRET_KEY ?? '';
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET ?? '';
    if (!key || !webhookSecret) {
      throw new PaymentProviderUnconfiguredError(
        'Stripe not configured (STRIPE_SECRET_KEY/_WEBHOOK_SECRET missing or empty)',
      );
    }
    const toleranceRaw = Number(process.env.STRIPE_WEBHOOK_TOLERANCE_SECONDS ?? '');
    _provider = createStripeProvider({
      STRIPE_SECRET_KEY: key,
      STRIPE_WEBHOOK_SECRET: webhookSecret,
      ...(process.env.STRIPE_API_URL ? { STRIPE_API_URL: process.env.STRIPE_API_URL } : {}),
      ...(Number.isFinite(toleranceRaw) && toleranceRaw > 0
        ? { STRIPE_WEBHOOK_TOLERANCE_SECONDS: toleranceRaw }
        : {}),
    });
    _cachedKind = 'stripe';
    return _provider;
  }

  if (kind === 'saspay') {
    const url = process.env.SASPAY_API_URL ?? '';
    const key = process.env.SASPAY_API_KEY ?? '';
    const webhookSecret = process.env.SASPAY_WEBHOOK_SECRET ?? '';
    if (!url || !key || !webhookSecret) {
      throw new PaymentProviderUnconfiguredError(
        'Saspay not configured (SASPAY_API_URL/_API_KEY/_WEBHOOK_SECRET missing or empty)',
      );
    }
    const chargeFlowRaw = (process.env.SASPAY_CHARGE_FLOW ?? '').toLowerCase().trim();
    const chargeFlow: 'softpay' | 'checkout' =
      chargeFlowRaw === 'checkout' ? 'checkout' : 'softpay';
    _provider = createSaspayProvider({
      SASPAY_API_URL: url,
      SASPAY_API_KEY: key,
      SASPAY_WEBHOOK_SECRET: webhookSecret,
      SASPAY_CHARGE_FLOW: chargeFlow,
      ...(process.env.SASPAY_DEFAULT_NETWORK
        ? { SASPAY_DEFAULT_NETWORK: process.env.SASPAY_DEFAULT_NETWORK }
        : {}),
      ...(process.env.SASPAY_DEFAULT_COUNTRY
        ? { SASPAY_DEFAULT_COUNTRY: process.env.SASPAY_DEFAULT_COUNTRY }
        : {}),
    });
    _cachedKind = 'saspay';
    return _provider;
  }

  // bictorys (default)
  const url = process.env.BICTORYS_API_URL ?? '';
  const key = process.env.BICTORYS_API_KEY ?? '';
  const webhookSecret = process.env.BICTORYS_WEBHOOK_SECRET ?? '';
  if (!url || !key || !webhookSecret) {
    throw new PaymentProviderUnconfiguredError(
      'Bictorys not configured (BICTORYS_API_URL/_API_KEY/_WEBHOOK_SECRET missing or empty)',
    );
  }
  _provider = createBictorysProvider({
    BICTORYS_API_URL: url,
    BICTORYS_API_KEY: key,
    BICTORYS_WEBHOOK_SECRET: webhookSecret,
  });
  _cachedKind = 'bictorys';
  return _provider;
}

/**
 * Module-level CircuitBreaker — multi-pod safe when Upstash is
 * configured (V5 §F-S5), otherwise identical single-instance behavior.
 * The breaker `name` is derived from the ACTIVE provider at import
 * time: switching PAYMENT_PROVIDER between pods causes two independent
 * counter sets in Redis, which is the correct behavior (a Bictorys
 * outage does not open the Saspay breaker and vice-versa).
 *
 * D-PAY-02 thresholds:
 *   - failureThreshold = 5 failures within
 *   - windowMs = 30 000 (30s rolling window)
 *   - cooldownMs = 60 000 (open → half-open delay)
 */
export const breaker = new RedisCircuitBreaker({
  name: `${resolveActiveKind()}.charge`,
  failureThreshold: 5,
  windowMs: 30_000,
  cooldownMs: 60_000,
  redis,
});

/**
 * Test-only escape hatch — clears the cached provider so a test can
 * mutate env (PAYMENT_PROVIDER, BICTORYS_*, SASPAY_*) and re-trigger
 * lazy init. Never call this from application code.
 *
 * @internal
 */
export function __resetProviderSingleton(): void {
  _provider = null;
  _cachedKind = null;
}
