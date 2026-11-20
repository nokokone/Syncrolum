export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';

const DEFAULT_TRENDS = [
  {
    source: 'GOOGLE',
    region: 'CI',
    title: 'spurs vs coventry',
    metricLabel: '25.8K Search',
  },
  {
    source: 'GOOGLE',
    region: 'CI',
    title: 'posiciones de unión...',
    metricLabel: '20K Search',
  },
  {
    source: 'WIKIPEDIA',
    region: 'CI',
    title: 'Jailer 2',
    metricLabel: '321.9K Views',
  },
  {
    source: 'WIKIPEDIA',
    region: 'CI',
    title: 'Elizabeth Holmes',
    metricLabel: '301.3K Views',
  },
  {
    source: 'PINTEREST',
    region: 'CI',
    title: 'spring nails',
    metricLabel: '1015 Pins',
  },
  {
    source: 'PINTEREST',
    region: 'CI',
    title: 'spring outfits',
    metricLabel: '946 Pins',
  },
  {
    source: 'GOOGLE',
    region: 'CI',
    title: 'IA générative & Automatisation',
    metricLabel: '68.4K Search',
  },
  {
    source: 'YOUTUBE',
    region: 'CI',
    title: 'Tunnel de Vente Mobile Money',
    metricLabel: '94.2K Views',
  },
];

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    let trends = await prisma.socialTrendCache.findMany({
      orderBy: { fetchedAt: 'desc' },
      take: 8,
    });

    if (trends.length === 0) {
      await prisma.socialTrendCache.createMany({
        data: DEFAULT_TRENDS,
      });
      trends = await prisma.socialTrendCache.findMany({
        orderBy: { fetchedAt: 'desc' },
        take: 8,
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
      searchesUsedToday: 4,
      totalSearchesLimit: 100,
    });
  });
}
