// Cron: publish SCHEDULED SocialPost rows whose scheduledAt has elapsed.
// Runs every minute. Must authenticate via CRON_SECRET.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { verifyCronSecret } from '@/lib/server/cron/auth';
import { drainScheduledSocialPosts } from '@/lib/syncrolum/social/publisher';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const unauthorized = verifyCronSecret(req);
    if (unauthorized) return unauthorized;
    const result = await drainScheduledSocialPosts(25);
    log.info('cron.social-publish-drain', result);
    return NextResponse.json({ ok: true, ...result });
  });
}
