/**
 * POST /api/cron/outbox-dead-audit — V5 §F-S4 — daily audit of DEAD outbox rows.
 *
 * Previously the outbox dispatcher pushed failed-5× events to `status=DEAD`
 * and that was it: nothing scanned them, nothing alerted. A silent
 * accumulation of DEAD meant an operator only noticed a regression when
 * tickets piled up. This cron is the DLQ monitoring piece.
 *
 * Runs daily (06:00 UTC per vercel.json). For each tick:
 *   1. Counts DEAD rows created in the last 24h, grouped by `kind` (the
 *      outbox event type: notification.*, email.*, …).
 *   2. If the total exceeds OUTBOX_DEAD_ALERT_THRESHOLD (default 10),
 *      emits a Sentry message at `error` level so on-call is paged.
 *   3. Always logs the counts so the dashboard can trend them.
 *
 * Non-destructive: this cron NEVER deletes or requeues DEAD rows. Requeue
 * is a human decision taken from /api/admin/outbox/requeue/[id] after the
 * root cause is fixed.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { verifyCronSecret } from '@/lib/server/cron/auth';
import { withLease } from '@/lib/server/leader-lease';
import { redis } from '@/lib/server/redis';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { captureRouteError, captureRouteMessage } from '@/lib/server/sentry';
import { emitMetric } from '@/lib/server/metrics';

const DEFAULT_THRESHOLD = 10;
const LEASE_TTL_MS = 120_000;

export async function POST(req: NextRequest): Promise<NextResponse> {
  const fail = verifyCronSecret(req);
  if (fail) return fail;

  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const threshold = Number(process.env.OUTBOX_DEAD_ALERT_THRESHOLD ?? DEFAULT_THRESHOLD);
    let total = 0;
    let topKinds: Array<{ kind: string; count: number }> = [];
    let leased = false;

    try {
      await withLease(redis ?? undefined, 'outbox-dead-audit', LEASE_TTL_MS, async () => {
        leased = true;
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const rows = await prisma.outboxEvent.groupBy({
          by: ['kind'],
          where: { status: 'DEAD', createdAt: { gte: since } },
          _count: { _all: true },
        });
        topKinds = rows
          .map((r) => ({ kind: r.kind, count: r._count._all }))
          .sort((a, b) => b.count - a.count);
        total = topKinds.reduce((acc, r) => acc + r.count, 0);

        log.info('cron.outbox-dead-audit', { total, threshold, topKinds });
        // V5 §F-S7 — daily DEAD backlog metric, one event per tick.
        emitMetric('outbox.dead_24h', total);

        if (total > threshold) {
          captureRouteMessage(
            `Outbox DEAD backlog ${total} > ${threshold} in 24h`,
            {
              route: 'POST /api/cron/outbox-dead-audit',
              total,
              threshold,
              topKinds: JSON.stringify(topKinds),
            },
            'error',
          );
        }
      });
    } catch (err) {
      captureRouteError(err, { route: 'POST /api/cron/outbox-dead-audit' });
      log.error('cron.outbox-dead-audit.failed', {
        error: err instanceof Error ? err.message : String(err),
      });
      return NextResponse.json({ ok: false, error: 'AUDIT_FAILED' }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      leased,
      threshold,
      total,
      topKinds,
    });
  });
}

// Vercel Cron sends HTTP GET by default; export GET handler as alias.
export { POST as GET };
