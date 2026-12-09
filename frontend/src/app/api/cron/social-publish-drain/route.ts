// Cron: publish SCHEDULED SocialPost rows whose scheduledAt has elapsed.
// Runs every minute. Must authenticate via CRON_SECRET.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { verifyCronSecret } from '@/lib/server/cron/auth';
import { withLease } from '@/lib/server/leader-lease';
import { redis } from '@/lib/server/redis';
import { drainScheduledSocialPosts } from '@/lib/syncrolum/social/publisher';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const unauthorized = verifyCronSecret(req);
    if (unauthorized) return unauthorized;

    // V5 §F-S3 — lease pour éviter de publier le même post 2× (bannissement
    // réseau social). Tolérance zéro.
    let result: Awaited<ReturnType<typeof drainScheduledSocialPosts>> | null = null;
    await withLease(redis ?? undefined, 'social-publish-drain', 60_000, async () => {
      result = await drainScheduledSocialPosts(25);
      log.info('cron.social-publish-drain', result);
    });
    return NextResponse.json({ ok: true, leased: result !== null, ...(result ?? {}) });
  });
}
