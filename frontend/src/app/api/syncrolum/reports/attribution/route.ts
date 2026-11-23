export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { parseReportsDateRange, getReportsAttributionData } from '@/lib/server/reports/service';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const modeParam = (url.searchParams.get('mode') || 'SOURCE').toUpperCase();
    const mode = modeParam === 'CONVERSION' ? 'CONVERSION' : 'SOURCE';

    const { startDate, endDate, startDateStr, endDateStr } = parseReportsDateRange(url);
    const data = await getReportsAttributionData(auth.organizationId, startDate, endDate, mode);

    return NextResponse.json({
      startDate: startDateStr,
      endDate: endDateStr,
      ...data,
    });
  });
}
