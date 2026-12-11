export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { parseReportsDateRange, getReportsAdsData } from '@/lib/server/reports/service';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const providerParam = (url.searchParams.get('provider') || 'GOOGLE_ADS').toUpperCase();
    const provider = providerParam === 'FACEBOOK_ADS' ? 'FACEBOOK_ADS' : 'GOOGLE_ADS';
    const allowSample = url.searchParams.get('sample') === 'true';

    const { startDate, endDate, startDateStr, endDateStr } = parseReportsDateRange(url);
    const data = await getReportsAdsData(
      auth.organizationId,
      provider,
      startDate,
      endDate,
      allowSample,
    );

    return NextResponse.json({
      startDate: startDateStr,
      endDate: endDateStr,
      ...data,
    });
  });
}
