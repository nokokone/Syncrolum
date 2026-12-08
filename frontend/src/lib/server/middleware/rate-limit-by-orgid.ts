// E-06 — Per-organizationId rate limiter for cost-externalized actions.
//
// Goal: cap the blast radius when a legitimate sub-account's tokens
// are stolen (or a careless integration loops), so a single tenant
// cannot run up the bill on SMS, email, AI invocations or uploads.
//
// Pattern mirrors `enforceAdminRateLimit` (per-userId admin limiter):
// a `RedisRateLimitStore` keyed on `organizationId` with a named
// "bucket" (sms, email, ai, upload) so each action has its own window
// and threshold. The same window + ceiling applies to every org.
//
// Fail-closed in production when Redis is absent (WR-03), fail-open in
// dev/CI so local development without Upstash still works.
//
// Usage from a Route Handler (after resolving the org):
//   const limited = await enforceOrgRateLimit(auth.organizationId, 'sms');
//   if (limited) return limited;
import 'server-only';
import { NextResponse } from 'next/server';
import { redis } from '@/lib/server/redis';
import { RedisRateLimitStore } from '@/lib/server/rate-limit-store';

const ORG_PREFIX = 'rl:org:';

export type OrgRateBucket = 'sms' | 'email' | 'ai' | 'upload';

interface BucketConfig {
  windowMs: number;
  maxHits: number;
}

// Thresholds are opinionated defaults — generous for a legitimate org,
// tight enough to flag a runaway script. Override per deployment with
// RATE_LIMIT_ORG_<BUCKET>_WINDOW_MS / _MAX env vars if needed.
const DEFAULTS: Record<OrgRateBucket, BucketConfig> = {
  sms: { windowMs: 60_000, maxHits: 60 }, //  60 / minute
  email: { windowMs: 60_000, maxHits: 120 }, // 120 / minute
  ai: { windowMs: 60_000, maxHits: 60 }, //  60 / minute
  upload: { windowMs: 60_000, maxHits: 30 }, //  30 / minute
};

function resolveConfig(bucket: OrgRateBucket): BucketConfig {
  const base = DEFAULTS[bucket];
  const envWindow = Number(process.env[`RATE_LIMIT_ORG_${bucket.toUpperCase()}_WINDOW_MS`]);
  const envMax = Number(process.env[`RATE_LIMIT_ORG_${bucket.toUpperCase()}_MAX`]);
  return {
    windowMs: Number.isFinite(envWindow) && envWindow > 0 ? envWindow : base.windowMs,
    maxHits: Number.isFinite(envMax) && envMax > 0 ? envMax : base.maxHits,
  };
}

/**
 * Enforce the per-organization rate limit for the given cost bucket.
 * Returns a NextResponse (429 / 503) when the org is throttled or the
 * backend is unavailable in production; returns null otherwise.
 */
export async function enforceOrgRateLimit(
  organizationId: string,
  bucket: OrgRateBucket,
): Promise<NextResponse | null> {
  const { windowMs, maxHits } = resolveConfig(bucket);

  if (!redis) {
    if (process.env.NODE_ENV === 'production') {
      // WR-03 — fail closed. Silent disablement of the per-org limit
      // in production is exactly the inverse of the E-06 mitigation.
      return NextResponse.json(
        {
          error: 'RATE_LIMIT_BACKEND_UNAVAILABLE',
          message: 'Rate-limit backend unavailable.',
        },
        { status: 503 },
      );
    }
    return null;
  }

  const store = new RedisRateLimitStore({ redis, prefix: '', windowMs });
  const key = `${ORG_PREFIX}${bucket}:${organizationId}`;
  const { totalHits, resetTime } = await store.increment(key);
  if (totalHits > maxHits) {
    const retryAfter = Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 1000));
    return NextResponse.json(
      {
        error: 'TOO_MANY_REQUESTS',
        message: `Organisation rate limit (${bucket}) atteint ; réessayer sous ${retryAfter}s.`,
        bucket,
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(retryAfter),
          'X-RateLimit-Limit': String(maxHits),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': String(Math.ceil(resetTime.getTime() / 1000)),
          'X-RateLimit-Bucket': bucket,
        },
      },
    );
  }
  return null;
}
