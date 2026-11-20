// Cron: Refresh free social trends (Google Trends RSS, Wikipedia, YouTube)
// Runs every 6 hours (0 */6 * * *). Must authenticate via CRON_SECRET.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { verifyCronSecret } from '@/lib/server/cron/auth';
import { collectSocialTrends } from '@/lib/syncrolum/social/trends-collector';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const unauthorized = verifyCronSecret(req);
    if (unauthorized) return unauthorized;

    const result = await collectSocialTrends();
    log.info('cron.social-trends', result);
    return NextResponse.json({ ok: true, ...result });
  });
}
