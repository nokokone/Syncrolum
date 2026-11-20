export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';
import { getSocialSearchQuota } from '@/lib/syncrolum/social/quota';
import { collectSocialTrends } from '@/lib/syncrolum/social/trends-collector';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const quota = await getSocialSearchQuota(auth.organizationId);

    let trends = await prisma.socialTrendCache.findMany({
      orderBy: { fetchedAt: 'desc' },
      take: 12,
    });

    // Si les tendances sont vides ou plus vieilles que 6h, réactualisation automatique
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
    const isStale = trends.length === 0 || (trends[0] && trends[0].fetchedAt < sixHoursAgo);

    if (isStale) {
      await collectSocialTrends().catch(() => null);
      trends = await prisma.socialTrendCache.findMany({
        orderBy: { fetchedAt: 'desc' },
        take: 12,
      });
    }

    return NextResponse.json({
      trends: trends.map((t) => ({
        id: t.id,
        keyword: t.title,
        category: `Trending on ${t.source}`,
        source: t.source,
        metric: t.metricLabel,
        metricLabel: t.metricLabel,
        region: t.region,
      })),
      quota,
      searchesUsedToday: quota.usedToday,
      totalSearchesLimit: quota.limit,
    });
  });
}
