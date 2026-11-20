// Cron: Daily Social Listening & Sentiment Analysis (08h00 / 09h00)
// Runs daily. Calculates sentiment and triggers alert emails via Resend/BYO SMTP if threshold exceeded.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { verifyCronSecret } from '@/lib/server/cron/auth';
import { runDailySocialListeningCron } from '@/lib/syncrolum/social/sentiment-analyzer';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const unauthorized = verifyCronSecret(req);
    if (unauthorized) return unauthorized;

    const result = await runDailySocialListeningCron();
    log.info('cron.social-listening', result);
    return NextResponse.json({ ok: true, ...result });
  });
}
