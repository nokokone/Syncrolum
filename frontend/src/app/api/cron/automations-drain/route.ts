// Cron: drain PENDING AutomationRun rows whose scheduledAt has elapsed.
// Runs every minute (vercel.json). Must authenticate via CRON_SECRET.
//
// Why this exists: fireAutomations() persists PENDING rows atomically with
// the triggering mutation, then kicks off a best-effort inline execution.
// If the serverless function dies before the inline run finishes (cold-start
// scale-down, OOM, timeout), the PENDING row survives and this drainer picks
// it up on the next tick, with exponential backoff and a max attempt count.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { verifyCronSecret } from '@/lib/server/cron/auth';
import { withLease } from '@/lib/server/leader-lease';
import { redis } from '@/lib/server/redis';
import { drainAutomations } from '@/lib/syncrolum/automations';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const unauthorized = verifyCronSecret(req);
    if (unauthorized) return unauthorized;

    // V5 §F-S3 — lease pour éviter la double-exécution en multi-region.
    let result: Awaited<ReturnType<typeof drainAutomations>> | null = null;
    await withLease(redis ?? undefined, 'automations-drain', 60_000, async () => {
      result = await drainAutomations(50);
      log.info('cron.automations-drain', result);
    });
    return NextResponse.json({ ok: true, leased: result !== null, ...(result ?? {}) });
  });
}
