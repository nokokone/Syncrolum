// Cron: Refresh free social trends (Google Trends RSS, Wikipedia, YouTube)
// Runs every 6 hours (0 */6 * * *). Must authenticate via CRON_SECRET.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { verifyCronSecret } from '@/lib/server/cron/auth';
import { withLease } from '@/lib/server/leader-lease';
import { redis } from '@/lib/server/redis';
import { collectSocialTrends } from '@/lib/syncrolum/social/trends-collector';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const unauthorized = verifyCronSecret(req);
    if (unauthorized) return unauthorized;

    // V5 §F-S3 — lease pour éviter des collectes redondantes (coût API).
    let result: Awaited<ReturnType<typeof collectSocialTrends>> | null = null;
    await withLease(redis ?? undefined, 'social-trends', 1_200_000, async () => {
      result = await collectSocialTrends();
      log.info('cron.social-trends', result);
    });
    return NextResponse.json({ ok: true, leased: result !== null, ...(result ?? {}) });
  });
}
