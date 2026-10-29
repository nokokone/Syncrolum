// PATCH  /api/syncrolum/widgets/[id]  — update chart type, title, width, position
// DELETE /api/syncrolum/widgets/[id]  — remove widget from its dashboard
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError, pickDefined } from '../../_helpers';

const PatchBody = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  chartType: z.enum(['NUMBER', 'BAR', 'PIE', 'LIST']).optional(),
  width: z.number().int().min(1).max(4).optional(),
  position: z.number().int().min(0).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const row = await prisma.dashboardWidget.findFirst({
      where: { id, dashboard: { organizationId: auth.organizationId } },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    const updated = await prisma.dashboardWidget.update({
      where: { id },
      data: pickDefined(parsed.data),
    });
    return NextResponse.json({ ok: true, widget: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const row = await prisma.dashboardWidget.findFirst({
      where: { id, dashboard: { organizationId: auth.organizationId } },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    await prisma.dashboardWidget.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
