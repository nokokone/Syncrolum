// GET    /api/syncrolum/opportunities/saved-views — list saved views
// POST   /api/syncrolum/opportunities/saved-views — create a saved view
// DELETE /api/syncrolum/opportunities/saved-views — delete a saved view (?id=...)
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const CreateSavedViewBody = z.object({
  name: z.string().trim().min(1).max(100),
  pipelineId: z.string().optional().nullable(),
  filtersJson: z.record(z.string(), z.any()).default({}),
  sortJson: z.record(z.string(), z.any()).default({}),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const pipelineId = url.searchParams.get('pipelineId');

    const views = await prisma.opportunitySavedView.findMany({
      where: {
        organizationId: auth.organizationId,
        ...(pipelineId ? { OR: [{ pipelineId }, { pipelineId: null }] } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ views });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = CreateSavedViewBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400, parsed.error.message);

    const { name, pipelineId, filtersJson, sortJson } = parsed.data;

    const view = await prisma.opportunitySavedView.create({
      data: {
        organizationId: auth.organizationId,
        name,
        pipelineId: pipelineId ?? null,
        filtersJson: filtersJson as Prisma.InputJsonValue,
        sortJson: sortJson as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({ ok: true, view }, { status: 201 });
  });
}

export async function DELETE(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    if (!id) return jsonError('MISSING_ID', 400, 'Identifiant requis');

    const existing = await prisma.opportunitySavedView.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('VIEW_NOT_FOUND', 404, 'Vue introuvable');

    await prisma.opportunitySavedView.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true });
  });
}
