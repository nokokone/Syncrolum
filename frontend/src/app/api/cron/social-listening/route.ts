// Cron: Daily Social Listening & Sentiment Analysis (08h00 / 09h00)
// Runs daily. Calculates sentiment and triggers alert emails via Resend/BYO SMTP if threshold exceeded.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { verifyCronSecret } from '@/lib/server/cron/auth';
import { withLease } from '@/lib/server/leader-lease';
import { redis } from '@/lib/server/redis';
import { runDailySocialListeningCron } from '@/lib/syncrolum/social/sentiment-analyzer';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const unauthorized = verifyCronSecret(req);
    if (unauthorized) return unauthorized;

    // V5 §F-S3 — lease pour éviter les double-ingestions sociales.
    let result: Awaited<ReturnType<typeof runDailySocialListeningCron>> | null = null;
    await withLease(redis ?? undefined, 'social-listening', 600_000, async () => {
      result = await runDailySocialListeningCron();
      log.info('cron.social-listening', result);
    });
    return NextResponse.json({ ok: true, leased: result !== null, ...(result ?? {}) });
  });
}
