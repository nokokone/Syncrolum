/**
 * V5.5 §F-C2 — usage pricing rate card.
 *
 * Computes `costCentsXof` (XOF centimes, integer) from a `(bucket,
 * count)` pair. The rate card is read from env with sensible defaults
 * shipped in code so a fresh deploy prices everything at reasonable
 * values without extra configuration.
 *
 * Why env-driven, not a DB table (for now):
 *   - This starter is headless and the price point is a business
 *     decision the fork makes once. Env vars let a fork set prices in
 *     Vercel Environments (preview vs production) without migrations.
 *   - Per-organization resale pricing belongs in `SaasPlan.rebillingMarkups`
 *     (already shipped). This helper gives the baseline provider-cost
 *     the agency re-prices on top of.
 *   - When a fork needs per-tenant pricing it adds a `UsageRateCard`
 *     table and swaps `getRateCard()` to read from it. The call sites
 *     (the cron and any ad-hoc re-pricing script) do not change.
 *
 * Units — ALL prices are in XOF centimes (1 XOF = 100 centimes), as
 * integers, to match the project's payment-amount invariant.
 *
 * Defaults (override via env) — chosen to be visibly non-zero so a
 * fresh deploy produces a readable cost-per-tenant dashboard, not
 * calibrated to any specific provider rate card:
 *   sms          → 10 centimes per message        (USAGE_PRICE_SMS_CENTS)
 *   email        → 1 centime per recipient        (USAGE_PRICE_EMAIL_CENTS)
 *   ai_tokens    → 2 centimes per 10 tokens       (USAGE_PRICE_AI_TOKEN_CENTS_PER_10)
 *                  — mirrors ai-billing.ts 0.2 cent/token math
 *   upload_bytes → 5 centimes per MB stored       (USAGE_PRICE_UPLOAD_PER_MB_CENTS)
 */
import 'server-only';
import type { UsageBucket } from './index';

const DEFAULTS = {
  smsCents: 10,
  emailCents: 1,
  aiTokenCentsPer10: 2,
  uploadPerMbCents: 5,
} as const;

export interface RateCard {
  smsCents: number;
  emailCents: number;
  aiTokenCentsPer10: number;
  uploadPerMbCents: number;
}

/**
 * Reads the rate card from env; falls back to the shipped defaults.
 * Called at every pricing pass so a cron tick picks up a redeploy's
 * new values without a restart (Vercel Functions reuse instances —
 * see Fluid Compute).
 */
export function getRateCard(): RateCard {
  const parse = (name: string, fallback: number): number => {
    const raw = process.env[name];
    if (!raw) return fallback;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  return {
    smsCents: parse('USAGE_PRICE_SMS_CENTS', DEFAULTS.smsCents),
    emailCents: parse('USAGE_PRICE_EMAIL_CENTS', DEFAULTS.emailCents),
    aiTokenCentsPer10: parse('USAGE_PRICE_AI_TOKEN_CENTS_PER_10', DEFAULTS.aiTokenCentsPer10),
    uploadPerMbCents: parse('USAGE_PRICE_UPLOAD_PER_MB_CENTS', DEFAULTS.uploadPerMbCents),
  };
}

/**
 * Translate a bucket count into XOF centimes. Returns `null` when the
 * bucket is unknown (future bucket added without a price column) so
 * the cron can skip it and log a warning rather than invent a cost.
 *
 * `count` is a `bigint` because OrganizationUsage.count is BigInt in
 * Prisma — upload_bytes alone can exceed 2^31 for a busy tenant. The
 * returned cost is a regular `number`: XOF cents of a single period
 * stays safely under 2^53 for any plausible tenant (max safe int is
 * 9e15 cents = 9e13 XOF = 9e10 EUR of SMS traffic in a day).
 */
export function computeCostCentsXof(
  bucket: UsageBucket | string,
  count: bigint,
  card: RateCard = getRateCard(),
): number | null {
  if (count <= 0n) return 0;
  // Keep arithmetic in bigint while the multiplier can yield large
  // numbers (upload bytes), then clamp to a safe JS number at the end.
  const clampToNumber = (big: bigint): number => {
    if (big <= BigInt(Number.MAX_SAFE_INTEGER)) return Number(big);
    return Number.MAX_SAFE_INTEGER;
  };

  switch (bucket) {
    case 'sms':
      return clampToNumber(count * BigInt(card.smsCents));
    case 'email':
      return clampToNumber(count * BigInt(card.emailCents));
    case 'ai_tokens':
      // cents = tokens * (centsPer10 / 10) — integer arithmetic to
      // avoid a float penny loss when tokens isn't a multiple of 10.
      // CEILING rounding (always rounds up on remainder) so a single-
      // token call still bills something instead of truncating to
      // zero, and partial-cent fractions always favor the provider
      // (consistent with every cloud usage-metering convention).
      return clampToNumber((count * BigInt(card.aiTokenCentsPer10) + 9n) / 10n);
    case 'upload_bytes': {
      // cents = ceil(bytes / 1_048_576) * perMb — a partial MB rounds
      // up (fair to the provider, consistent with every cloud
      // storage vendor's metering).
      const MB = 1_048_576n;
      const mb = (count + MB - 1n) / MB;
      return clampToNumber(mb * BigInt(card.uploadPerMbCents));
    }
    default:
      return null;
  }
}
