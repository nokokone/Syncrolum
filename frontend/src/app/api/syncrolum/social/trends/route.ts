export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';

export interface TrendCard {
  id: string;
  keyword: string;
  category: string;
  source: 'Google' | 'Wikipedia' | 'Pinterest' | 'YouTube';
  metric: string;
  metricLabel: string;
  icon: string;
}

const TRENDING_CATALOG: TrendCard[] = [
  {
    id: 't-1',
    keyword: 'spurs vs coventry',
    category: 'Trending on Google',
    source: 'Google',
    metric: '25.8K',
    metricLabel: 'Search',
    icon: 'google',
  },
  {
    id: 't-2',
    keyword: 'posiciones de unión...',
    category: 'Trending on Google',
    source: 'Google',
    metric: '20K',
    metricLabel: 'Search',
    icon: 'google',
  },
  {
    id: 't-3',
    keyword: 'Jailer 2',
    category: 'Wikipedia pageviews',
    source: 'Wikipedia',
    metric: '321.9K',
    metricLabel: 'Views',
    icon: 'wikipedia',
  },
  {
    id: 't-4',
    keyword: 'Elizabeth Holmes',
    category: 'Wikipedia pageviews',
    source: 'Wikipedia',
    metric: '301.3K',
    metricLabel: 'Views',
    icon: 'wikipedia',
  },
  {
    id: 't-5',
    keyword: 'spring nails',
    category: 'Trending on Pinterest',
    source: 'Pinterest',
    metric: '1015',
    metricLabel: 'Pins',
    icon: 'pinterest',
  },
  {
    id: 't-6',
    keyword: 'spring outfits',
    category: 'Trending on Pinterest',
    source: 'Pinterest',
    metric: '946',
    metricLabel: 'Pins',
    icon: 'pinterest',
  },
  {
    id: 't-7',
    keyword: 'IA générative & Automatisation',
    category: 'Trending on Google',
    source: 'Google',
    metric: '68.4K',
    metricLabel: 'Search',
    icon: 'google',
  },
  {
    id: 't-8',
    keyword: 'Tunnel de Vente Mobile Money',
    category: 'YouTube keywords',
    source: 'YouTube',
    metric: '94.2K',
    metricLabel: 'Views',
    icon: 'youtube',
  },
];

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    return NextResponse.json({
      trends: TRENDING_CATALOG,
      searchesUsedToday: 4,
      totalSearchesLimit: 100,
    });
  });
}
