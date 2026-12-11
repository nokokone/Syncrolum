// GET    /api/syncrolum/smart-lists/[id] — get smart list detail
// PATCH  /api/syncrolum/smart-lists/[id] — update smart list name or rules
// DELETE /api/syncrolum/smart-lists/[id] — delete smart list
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { SmartListRulesSchema } from '@/lib/syncrolum/filters/query-builder';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const smartList = await prisma.smartList.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!smartList) return jsonError('NOT_FOUND', 404);
    return NextResponse.json({ smartList });
  });
}

const PatchBody = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  rulesJson: SmartListRulesSchema.optional(),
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

    const existing = await prisma.smartList.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400);
    }

    const parsed = PatchBody.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const updateData: {
      name?: string;
      rulesJson?: import('@prisma/client').Prisma.InputJsonValue;
    } = {};

    if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
    if (parsed.data.rulesJson !== undefined) {
      updateData.rulesJson = parsed.data
        .rulesJson as unknown as import('@prisma/client').Prisma.InputJsonValue;
    }

    const smartList = await prisma.smartList.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ smartList });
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

    const existing = await prisma.smartList.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    await prisma.smartList.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true });
  });
}
