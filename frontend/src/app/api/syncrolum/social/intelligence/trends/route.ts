export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../../_helpers';
import { refreshSocialTrends } from '@/lib/syncrolum/social/trends-fetcher';
import { getSocialSearchQuota } from '@/lib/syncrolum/social/quota';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const region = (searchParams.get('region') || 'CI').toUpperCase();
    const source = searchParams.get('source')?.toUpperCase();

    // 1. Vérification de la fraîcheur du cache pour cette région
    const latest = await prisma.socialTrendCache.findFirst({
      where: { region },
      orderBy: { fetchedAt: 'desc' },
      select: { fetchedAt: true },
    });

    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
    const isStale = !latest || latest.fetchedAt < sixHoursAgo;

    if (isStale) {
      // Refresh en arrière-plan sans bloquer
      refreshSocialTrends(region).catch(() => {});
    }

    // 2. Récupération des tendances depuis Neon
    const trends = await prisma.socialTrendCache.findMany({
      where: {
        region,
        ...(source ? { source } : {}),
      },
      orderBy: { fetchedAt: 'desc' },
      take: 50,
    });

    const quota = await getSocialSearchQuota(auth.organizationId);

    return NextResponse.json({
      trends,
      region,
      quota,
      cachedAt: latest?.fetchedAt ?? new Date(),
    });
  });
}
