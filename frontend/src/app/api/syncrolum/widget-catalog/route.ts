// GET /api/syncrolum/widget-catalog — returns the available metric widgets for the picker UI.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../_helpers';
import { METRIC_CATALOG } from '@/lib/syncrolum/metrics';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    return NextResponse.json({
      items: METRIC_CATALOG.map((m) => ({
        slug: m.slug,
        label: m.label,
        category: m.category,
        description: m.description,
        defaultChart: m.defaultChart,
        availableCharts: m.availableCharts,
      })),
    });
  });
}
