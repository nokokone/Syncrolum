// ADMIN-BREAKER-RESET — POST /api/admin/payments/breaker/[provider]/reset
//
// SUPERADMIN force-reset of a provider's circuit breaker across the
// fleet. DELs the three Redis keys documented in
// `lib/server/payments/circuit-breaker-redis.ts`:
//
//   circuit:<provider>.charge:openedAt
//   circuit:<provider>.charge:failures
//   circuit:<provider>.charge:probe
//
// Equivalent to `breaker.reset()` but keyed off a static provider name
// so the reset works even when the active provider (set by
// PAYMENT_PROVIDER env) is different from the one being reset. Useful
// after migrating providers while the old counters are still mid-window.
//
// Idempotent: calling it on a provider whose keys don't exist is a
// no-op (200 { ok: true, deleted: 0 }).
//
// Audit: logAdminAction('breaker.reset') + metadata { provider, deleted }
// in the same transaction-less flow (Redis is outside Prisma — the
// audit row lives in its own tx).
export const runtime = 'nodejs';

import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { verifyCsrf } from '@/lib/server/auth';
import { requireSuperadmin } from '@/lib/server/middleware';
import { prisma } from '@/lib/server/prisma';
import { logAdminAction } from '@/lib/server/admin/audit';
import { enforceAdminRateLimit } from '@/lib/server/middleware/rate-limit-by-userid';
import { getRedis } from '@/lib/server/redis';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { BREAKER_PROVIDERS } from '../../route';

const VALID = new Set<string>(BREAKER_PROVIDERS);

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ provider: string }> },
): Promise<NextResponse> {
  const reqCtx = makeRequestContext(req.headers);
  return withRequestContext(reqCtx, async () => {
    const csrfFail = verifyCsrf(req);
    if (csrfFail) return csrfFail;

    const auth = await requireSuperadmin();
    if (auth instanceof NextResponse) return auth;

    const limited = await enforceAdminRateLimit(auth.admin.id);
    if (limited) return limited;

    const { provider: rawProvider } = await ctx.params;
    const provider = rawProvider.toLowerCase().trim();
    if (!VALID.has(provider)) {
      return NextResponse.json(
        { error: 'INVALID_PROVIDER', message: `Unknown provider: ${rawProvider}` },
        { status: 400 },
      );
    }

    const redis = getRedis();
    if (!redis) {
      return NextResponse.json(
        {
          error: 'REDIS_UNAVAILABLE',
          message:
            'Upstash Redis not configured — breaker state is in-memory (per-pod). Restart the pod to reset.',
        },
        { status: 503 },
      );
    }

    const keys = [
      `circuit:${provider}.charge:openedAt`,
      `circuit:${provider}.charge:failures`,
      `circuit:${provider}.charge:probe`,
    ];

    let deleted = 0;
    try {
      const result = await redis.del(...keys);
      deleted = typeof result === 'number' ? result : 0;
    } catch (err) {
      return NextResponse.json(
        {
          error: 'REDIS_ERROR',
          message: err instanceof Error ? err.message : 'Redis DEL failed',
        },
        { status: 502 },
      );
    }

    await logAdminAction(prisma, {
      actorId: auth.admin.id,
      action: 'breaker.reset',
      targetType: 'CircuitBreaker',
      targetId: `${provider}.charge`,
      metadata: { provider, deleted },
    });

    return NextResponse.json({ ok: true, provider, deleted }, { status: 200 });
  });
}
