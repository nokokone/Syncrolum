export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { parseReportsDateRange, getReportsAppointmentsData } from '@/lib/server/reports/service';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { startDate, endDate, startDateStr, endDateStr } = parseReportsDateRange(
      new URL(req.url),
    );
    const data = await getReportsAppointmentsData(auth.organizationId, startDate, endDate);

    return NextResponse.json({
      startDate: startDateStr,
      endDate: endDateStr,
      ...data,
    });
  });
}
