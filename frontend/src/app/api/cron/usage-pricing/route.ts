/**
 * POST /api/cron/usage-pricing — V5.5 §F-C2 — fills OrganizationUsage.
 * costCentsXof for closed periods.
 *
 * Why offline and not inline at `incrementUsage` time:
 *   The counters are hot (every send, upload or AI call writes to
 *   them). Doing the pricing lookup + arithmetic on the hot path adds
 *   latency to every user-facing action for a value that is only read
 *   by billing dashboards. The cron runs hourly, prices rows once
 *   their period is CLOSED (today's daily / this month's monthly are
 *   still mutating and are explicitly skipped), and the admin UI
 *   reads a stable value.
 *
 * Idempotent: only touches rows where `costCentsXof IS NULL`. A rerun
 * is a no-op once the batch has landed. The rate card can be edited
 * via env — a rerun after an env change does NOT retroactively reprice
 * already-costed rows (deliberate: historical reporting stays stable).
 * To reprice, ops NULLs the column by hand first.
 *
 * Period closure (UTC):
 *   - daily  (`YYYY-MM-DD`): closed when `< dailyPeriod(now)` — i.e.
 *     from yesterday back.
 *   - monthly (`YYYY-MM`):   closed when `< monthlyPeriod(now)`.
 *
 * Observability:
 *   - `emitMetric('usage.priced', rowsPriced)` per tick (F-S7).
 *   - log.info with per-bucket totals for the dashboard.
 *   - Sentry breadcrumb on batch errors; one failed row never kills
 *     the whole batch.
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
import { captureRouteError } from '@/lib/server/sentry';
import { emitMetric } from '@/lib/server/metrics';
import { dailyPeriod, monthlyPeriod, type UsageBucket } from '@/lib/server/usage';
import { computeCostCentsXof, getRateCard } from '@/lib/server/usage/pricing';

const LEASE_TTL_MS = 120_000;
// Processing cap per tick so a backlog (rate card re-pricing after
// manual NULL) does not exceed the 60s maxDuration. At ~5ms per row
// this leaves plenty of headroom.
const BATCH_LIMIT = Number(process.env.USAGE_PRICING_BATCH_LIMIT ?? 1000);

function isClosedPeriod(period: string, today: string, thisMonth: string): boolean {
  // Daily keys match the `YYYY-MM-DD` length (10); monthly are 7.
  if (period.length === 10) return period < today;
  if (period.length === 7) return period < thisMonth;
  // Unknown shape — be conservative and treat as not-closed. The next
  // schema evolution that introduces weekly/quarterly keys adds its
  // own closure rule here.
  return false;
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const fail = verifyCronSecret(req);
  if (fail) return fail;

  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    let priced = 0;
    let skipped = 0;
    let failed = 0;
    const perBucket: Record<string, number> = {};

    try {
      await withLease(redis ?? undefined, 'usage-pricing', LEASE_TTL_MS, async () => {
        const today = dailyPeriod();
        const thisMonth = monthlyPeriod();
        const card = getRateCard();

        // Pull candidates in one query. Filtering the period in SQL
        // is awkward because the column is a text key with mixed
        // shapes (daily vs monthly), so we fetch rows missing a cost
        // and do the closure check in-process — BATCH_LIMIT caps the
        // load so the cron stays under its 60s budget even under
        // backlog.
        const rows = await prisma.organizationUsage.findMany({
          where: { costCentsXof: null },
          select: { id: true, bucket: true, period: true, count: true },
          orderBy: { updatedAt: 'asc' },
          take: BATCH_LIMIT,
        });

        for (const r of rows) {
          if (!isClosedPeriod(r.period, today, thisMonth)) {
            skipped++;
            continue;
          }
          const cost = computeCostCentsXof(r.bucket as UsageBucket, r.count, card);
          if (cost === null) {
            log.warn('usage-pricing.unknown_bucket', { bucket: r.bucket, id: r.id });
            skipped++;
            continue;
          }
          try {
            await prisma.organizationUsage.update({
              where: { id: r.id },
              data: { costCentsXof: cost },
            });
            priced++;
            perBucket[r.bucket] = (perBucket[r.bucket] ?? 0) + 1;
          } catch (writeErr) {
            failed++;
            log.warn('usage-pricing.write_failed', {
              id: r.id,
              bucket: r.bucket,
              err: writeErr instanceof Error ? writeErr.message : String(writeErr),
            });
          }
        }

        log.info('cron.usage-pricing', {
          scanned: rows.length,
          priced,
          skipped,
          failed,
          perBucket,
          limit: BATCH_LIMIT,
        });
        // V5 §F-S7 — one metric event per tick.
        emitMetric('usage.priced', priced, { failed: String(failed), skipped: String(skipped) });
      });
    } catch (err) {
      captureRouteError(err, {
        route: 'POST /api/cron/usage-pricing',
        priced,
        skipped,
        failed,
      });
      return NextResponse.json(
        { error: 'internal' },
        { status: 500, headers: { 'x-request-id': ctx.requestId } },
      );
    }

    return NextResponse.json(
      { ok: true, priced, skipped, failed, perBucket },
      { status: 200, headers: { 'x-request-id': ctx.requestId } },
    );
  });
}
