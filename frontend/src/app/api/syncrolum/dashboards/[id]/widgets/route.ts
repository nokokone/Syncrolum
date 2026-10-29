// POST /api/syncrolum/dashboards/[id]/widgets  — add a widget to the dashboard
// GET  /api/syncrolum/dashboards/[id]/widgets  — list widget metric catalog (for the picker)
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { METRIC_CATALOG, METRIC_MAP } from '@/lib/syncrolum/metrics';

const CreateBody = z.object({
  metric: z.string().min(1),
  chartType: z.enum(['NUMBER', 'BAR', 'PIE', 'LIST']).optional(),
  title: z.string().trim().min(1).max(120).optional(),
  width: z.number().int().min(1).max(4).optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    // Expose the catalog for the widget picker UI.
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

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const json = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const d = parsed.data;

    const dashboard = await prisma.dashboard.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!dashboard) return jsonError('NOT_FOUND', 404);

    const def = METRIC_MAP[d.metric];
    if (!def) return jsonError('INVALID_METRIC', 400);

    const chart = d.chartType ?? def.defaultChart;
    if (!def.availableCharts.includes(chart)) return jsonError('INVALID_CHART', 400);

    const last = await prisma.dashboardWidget.findFirst({
      where: { dashboardId: id },
      orderBy: { position: 'desc' },
      select: { position: true },
    });
    const nextPosition = (last?.position ?? -1) + 1;

    const widget = await prisma.dashboardWidget.create({
      data: {
        dashboardId: id,
        metric: d.metric,
        chartType: chart,
        title: d.title ?? def.label,
        position: nextPosition,
        width: d.width ?? (chart === 'NUMBER' ? 1 : 2),
      },
    });
    return NextResponse.json({ ok: true, widget }, { status: 201 });
  });
}
