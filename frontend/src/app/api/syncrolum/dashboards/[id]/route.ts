// GET    /api/syncrolum/dashboards/[id]  — one dashboard with its widgets + resolved metric data
// PATCH  /api/syncrolum/dashboards/[id]  — rename, toggle private, set default
// DELETE /api/syncrolum/dashboards/[id]  — delete (cascade widgets)
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError, pickDefined } from '../../_helpers';
import { resolveMetric, ensureDefaultDashboard } from '@/lib/syncrolum/metrics';

const PatchBody = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  isPrivate: z.boolean().optional(),
  isDefault: z.boolean().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    let dashboard = await prisma.dashboard.findFirst({
      where: {
        id,
        organizationId: auth.organizationId,
        OR: [{ isPrivate: false }, { ownerUserId: auth.userId }],
      },
      include: {
        widgets: { orderBy: { position: 'asc' } },
      },
    });
    if (!dashboard) return jsonError('NOT_FOUND', 404);

    // If default dashboard has no widgets, auto-populate with the 5 default analytical widgets
    if (dashboard.widgets.length === 0 && dashboard.isDefault) {
      dashboard = await ensureDefaultDashboard(auth.organizationId, auth.userId);
    }

    // Resolve metrics in parallel.
    const widgets = await Promise.all(
      dashboard.widgets.map(async (w) => ({
        ...w,
        data: await resolveMetric(w.metric, auth.organizationId),
      })),
    );
    return NextResponse.json({ dashboard: { ...dashboard, widgets } });
  });
}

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

    const row = await prisma.dashboard.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true, ownerUserId: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    // Only the owner can rename a private dashboard. Otherwise any org member.
    if (row.ownerUserId !== auth.userId && parsed.data.isPrivate !== undefined) {
      return jsonError('FORBIDDEN', 403);
    }

    // If marking default, unset other defaults first (transactional).
    if (parsed.data.isDefault) {
      await prisma.dashboard.updateMany({
        where: { organizationId: auth.organizationId, isDefault: true },
        data: { isDefault: false },
      });
    }

    const updated = await prisma.dashboard.update({
      where: { id },
      data: pickDefined(parsed.data),
    });
    return NextResponse.json({ ok: true, dashboard: updated });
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

    const row = await prisma.dashboard.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    await prisma.dashboard.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
