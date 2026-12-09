export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const UpdateManualActionSchema = z.object({
  status: z.enum(['PENDING', 'COMPLETED', 'SKIPPED']).optional(),
  notes: z.string().trim().optional().nullable(),
  assignedToId: z.string().optional().nullable(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = UpdateManualActionSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('INVALID_INPUT', 400, parsed.error.issues[0]?.message);
    }

    const existing = await prisma.manualActionItem.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) {
      return jsonError('NOT_FOUND', 404, 'Action manuelle introuvable');
    }

    const updateData: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.status === 'COMPLETED') {
      updateData.completedAt = new Date();
    } else if (parsed.data.status === 'PENDING') {
      updateData.completedAt = null;
    }

    const updated = await prisma.manualActionItem.update({
      where: { id },
      data: updateData,
      include: {
        contact: true,
        assignedTo: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    });

    return NextResponse.json({ item: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const existing = await prisma.manualActionItem.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) {
      return jsonError('NOT_FOUND', 404, 'Action manuelle introuvable');
    }

    await prisma.manualActionItem.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, deleted: true });
  });
}
