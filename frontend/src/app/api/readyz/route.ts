/**
 * Readiness probe — "this instance is fit to serve traffic".
 * Pings DB and (if configured) Redis, then reports outbox health counters
 * (backlog + 24h DEAD) as informative — they don't flip the probe to 503
 * because a stuck DEAD row doesn't make this pod unable to serve traffic;
 * external monitoring (UptimeRobot etc.) alerts on those numbers.
 *
 * Volet 5 §F-S4 — the outbox counters are exposed to make the invisible
 * accumulation of DEAD events visible to any HTTP monitor.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { redis } from '@/lib/server/redis';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PROBE_TIMEOUT_MS = 1_500;
const OUTBOX_PROBE_TIMEOUT_MS = 2_500;

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`probe timed out after ${ms}ms`)), ms),
    ),
  ]);
}

export async function GET() {
  const checks: Record<string, { ok: boolean; latencyMs?: number; error?: string }> = {};
  const outbox: {
    pendingBacklog?: number;
    processingInFlight?: number;
    dead24h?: number;
    error?: string;
  } = {};
  let allOk = true;

  {
    const t0 = Date.now();
    try {
      await withTimeout(prisma.$queryRawUnsafe('SELECT 1'), PROBE_TIMEOUT_MS);
      checks.database = { ok: true, latencyMs: Date.now() - t0 };
    } catch (err) {
      allOk = false;
      checks.database = {
        ok: false,
        latencyMs: Date.now() - t0,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  if (redis) {
    const t0 = Date.now();
    try {
      await withTimeout(redis.ping(), PROBE_TIMEOUT_MS);
      checks.redis = { ok: true, latencyMs: Date.now() - t0 };
    } catch (err) {
      allOk = false;
      checks.redis = {
        ok: false,
        latencyMs: Date.now() - t0,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  // Volet 5 §F-S4 — outbox health counters (informational, do not flip 503).
  if (allOk) {
    try {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const [pending, processing, dead] = await withTimeout(
        Promise.all([
          prisma.outboxEvent.count({ where: { status: 'PENDING' } }),
          prisma.outboxEvent.count({ where: { status: 'PROCESSING' } }),
          prisma.outboxEvent.count({ where: { status: 'DEAD', createdAt: { gte: since } } }),
        ]),
        OUTBOX_PROBE_TIMEOUT_MS,
      );
      outbox.pendingBacklog = pending;
      outbox.processingInFlight = processing;
      outbox.dead24h = dead;
    } catch (err) {
      outbox.error = err instanceof Error ? err.message : String(err);
    }
  }

  return NextResponse.json(
    { ok: allOk, time: new Date().toISOString(), checks, outbox },
    { status: allOk ? 200 : 503 },
  );
}
