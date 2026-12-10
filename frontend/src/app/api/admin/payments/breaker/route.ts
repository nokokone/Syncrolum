// ADMIN-BREAKER-STATE — GET /api/admin/payments/breaker
//
// Read-only snapshot of every provider's circuit-breaker state from
// Upstash Redis. Matches the key schema documented in
// `lib/server/payments/circuit-breaker-redis.ts`:
//
//   circuit:<name>:openedAt — unix-ms of the OPEN transition
//   circuit:<name>:failures — ZSET of recent failure timestamps
//   circuit:<name>:probe    — HALF_OPEN single-flight lock
//
// Where `<name>` is `<provider>.charge` per provider-singleton.ts
// (stripe.charge / paypal.charge / saspay.charge / bictorys.charge).
//
// Read-only on purpose — this endpoint never calls .execute() on the
// breaker (would be a side-effect) nor DELETE. Resets live on a
// separate POST endpoint under /[provider]/reset. The breaker files
// themselves stay PROTECTED; we only touch Redis via its public client.
//
// Thresholds (failureThreshold=5, windowMs=30s, cooldownMs=60s) match
// the hard-coded constants in provider-singleton.ts. If those change,
// this file must track.
export const runtime = 'nodejs';

import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/server/middleware';
import { enforceAdminRateLimit } from '@/lib/server/middleware/rate-limit-by-userid';
import { getRedis } from '@/lib/server/redis';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';

const PROVIDERS = ['stripe', 'paypal', 'saspay', 'bictorys'] as const;
type ProviderId = (typeof PROVIDERS)[number];
type BreakerStateLabel = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

// Must stay in sync with provider-singleton.ts.
const FAILURE_THRESHOLD = 5;
const WINDOW_MS = 30_000;
const COOLDOWN_MS = 60_000;

export interface ProviderBreakerDTO {
  provider: ProviderId;
  breakerName: string;
  state: BreakerStateLabel;
  openedAt: string | null;
  retryAt: string | null;
  failuresInWindow: number;
  probeHeld: boolean;
}

export interface BreakerStateResponse {
  generatedAt: string;
  redisAvailable: boolean;
  thresholds: {
    failureThreshold: number;
    windowMs: number;
    cooldownMs: number;
  };
  providers: ProviderBreakerDTO[];
}

function key(provider: ProviderId, suffix: 'openedAt' | 'failures' | 'probe'): string {
  return `circuit:${provider}.charge:${suffix}`;
}

function deriveState(openedAtMs: number | null, nowMs: number): BreakerStateLabel {
  if (openedAtMs === null || !Number.isFinite(openedAtMs)) return 'CLOSED';
  if (nowMs - openedAtMs >= COOLDOWN_MS) return 'HALF_OPEN';
  return 'OPEN';
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireAdmin('ADMIN');
    if (auth instanceof NextResponse) return auth;

    const limited = await enforceAdminRateLimit(auth.admin.id);
    if (limited) return limited;

    const now = Date.now();
    const redis = getRedis();

    if (!redis) {
      // No Upstash → in-memory fallback is in effect, which is per-pod
      // (not observable cross-fleet). Return a clear "unavailable" shape
      // so the UI can surface the caveat instead of implying everything
      // is CLOSED.
      const body: BreakerStateResponse = {
        generatedAt: new Date(now).toISOString(),
        redisAvailable: false,
        thresholds: {
          failureThreshold: FAILURE_THRESHOLD,
          windowMs: WINDOW_MS,
          cooldownMs: COOLDOWN_MS,
        },
        providers: PROVIDERS.map((p) => ({
          provider: p,
          breakerName: `${p}.charge`,
          state: 'CLOSED' as const,
          openedAt: null,
          retryAt: null,
          failuresInWindow: 0,
          probeHeld: false,
        })),
      };
      return NextResponse.json(body, {
        headers: { 'x-request-id': ctx.requestId, 'cache-control': 'private, no-store' },
      });
    }

    // Fan out all reads in parallel. For each provider we need:
    //  - openedAt (GET)
    //  - failuresInWindow (ZCARD after trimming stale entries ourselves
    //    by zcount with min=now-window — ZCOUNT avoids mutating the key)
    //  - probeHeld (EXISTS on the probe key)
    const results = await Promise.all(
      PROVIDERS.map(async (provider): Promise<ProviderBreakerDTO> => {
        try {
          const [openedAtRaw, failures, probeExists] = await Promise.all([
            redis.get<number | string | null>(key(provider, 'openedAt')),
            redis.zcount(key(provider, 'failures'), now - WINDOW_MS, '+inf'),
            redis.exists(key(provider, 'probe')),
          ]);
          const openedAt = openedAtRaw == null ? null : Number(openedAtRaw);
          const state = deriveState(openedAt, now);
          return {
            provider,
            breakerName: `${provider}.charge`,
            state,
            openedAt:
              openedAt !== null && Number.isFinite(openedAt)
                ? new Date(openedAt).toISOString()
                : null,
            retryAt:
              openedAt !== null && Number.isFinite(openedAt)
                ? new Date(openedAt + COOLDOWN_MS).toISOString()
                : null,
            failuresInWindow: typeof failures === 'number' ? failures : 0,
            probeHeld: typeof probeExists === 'number' ? probeExists > 0 : Boolean(probeExists),
          };
        } catch {
          // Soft-fail per provider: the other three are still useful.
          return {
            provider,
            breakerName: `${provider}.charge`,
            state: 'CLOSED',
            openedAt: null,
            retryAt: null,
            failuresInWindow: 0,
            probeHeld: false,
          };
        }
      }),
    );

    const body: BreakerStateResponse = {
      generatedAt: new Date(now).toISOString(),
      redisAvailable: true,
      thresholds: {
        failureThreshold: FAILURE_THRESHOLD,
        windowMs: WINDOW_MS,
        cooldownMs: COOLDOWN_MS,
      },
      providers: results,
    };
    return NextResponse.json(body, {
      headers: { 'x-request-id': ctx.requestId, 'cache-control': 'private, no-store' },
    });
  });
}

// Re-export the provider id list so the POST reset endpoint can validate
// its `[provider]` param against the same whitelist without redefining it.
export const BREAKER_PROVIDERS = PROVIDERS;
