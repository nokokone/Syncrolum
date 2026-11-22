// GET  /api/syncrolum/dashboards       — list user's dashboards
// POST /api/syncrolum/dashboards       — create a new dashboard
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';
import { ensureDefaultDashboard } from '@/lib/syncrolum/metrics';

const CreateBody = z.object({
  name: z.string().trim().min(1).max(120),
  isPrivate: z.boolean().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    let items = await prisma.dashboard.findMany({
      where: {
        organizationId: auth.organizationId,
        OR: [{ isPrivate: false }, { ownerUserId: auth.userId }],
      },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
      include: { _count: { select: { widgets: true } } },
    });

    // Auto-provision if no dashboard exists or if existing dashboards have no widgets
    const hasDefaultWithWidgets = items.some((d) => d.isDefault && (d._count?.widgets ?? 0) > 0);
    if (items.length === 0 || !hasDefaultWithWidgets) {
      await ensureDefaultDashboard(auth.organizationId, auth.userId);
      items = await prisma.dashboard.findMany({
        where: {
          organizationId: auth.organizationId,
          OR: [{ isPrivate: false }, { ownerUserId: auth.userId }],
        },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
        include: { _count: { select: { widgets: true } } },
      });
    }

    return NextResponse.json({ items });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const d = parsed.data;

    const dashboard = await prisma.dashboard.create({
      data: {
        organizationId: auth.organizationId,
        name: d.name,
        isPrivate: d.isPrivate ?? false,
        ownerUserId: auth.userId,
      },
    });
    return NextResponse.json({ ok: true, dashboard }, { status: 201 });
  });
}
