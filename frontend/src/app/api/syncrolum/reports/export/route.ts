export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import {
  parseReportsDateRange,
  getReportsOverviewData,
  getReportsAdsData,
  getReportsAttributionData,
  getReportsCallsData,
  getReportsAgentsData,
  getReportsAppointmentsData,
  generateReportsCsv,
} from '@/lib/server/reports/service';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const tab = url.searchParams.get('tab') || 'overview';
    const { startDate, endDate, startDateStr, endDateStr } = parseReportsDateRange(url);

    let rawData: any = {};
    if (tab === 'overview') {
      rawData = await getReportsOverviewData(auth.organizationId, startDate, endDate);
    } else if (tab === 'google-ads') {
      rawData = await getReportsAdsData(
        auth.organizationId,
        'GOOGLE_ADS',
        startDate,
        endDate,
        true,
      );
    } else if (tab === 'facebook-ads') {
      rawData = await getReportsAdsData(
        auth.organizationId,
        'FACEBOOK_ADS',
        startDate,
        endDate,
        true,
      );
    } else if (tab === 'attribution') {
      rawData = await getReportsAttributionData(auth.organizationId, startDate, endDate, 'SOURCE');
    } else if (tab === 'calls') {
      rawData = await getReportsCallsData(auth.organizationId, startDate, endDate);
    } else if (tab === 'agents') {
      rawData = await getReportsAgentsData(auth.organizationId, startDate, endDate);
    } else if (tab === 'appointments') {
      rawData = await getReportsAppointmentsData(auth.organizationId, startDate, endDate);
    } else {
      rawData = await getReportsOverviewData(auth.organizationId, startDate, endDate);
    }

    const csvContent = generateReportsCsv(tab, rawData);
    const filename = `rapport-${tab}-${startDateStr}-${endDateStr}.csv`;

    return new Response(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  });
}
