// PATCH  /api/syncrolum/tasks/[id]  — update (including status toggle)
// DELETE /api/syncrolum/tasks/[id]  — delete
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError, pickDefined } from '../../_helpers';
import { findForeignRef, foreignRefMessage } from '@/lib/server/tenant/ownership';

const PatchBody = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(5000).nullable().optional(),
  dueAt: z.string().datetime().nullable().optional(),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH']).optional(),
  status: z.enum(['TODO', 'DONE', 'CANCELLED']).optional(),
  contactId: z.string().nullable().optional(),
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
    const d = parsed.data;

    const row = await prisma.task.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true, status: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    // Isolation : le contact rattaché doit appartenir à l'organisation.
    const foreign = await findForeignRef(auth.organizationId, { contactId: d.contactId });
    if (foreign) return jsonError('INVALID_REFERENCE', 400, foreignRefMessage(foreign));

    const data = pickDefined({
      title: d.title,
      description: d.description,
      dueAt: d.dueAt !== undefined ? (d.dueAt ? new Date(d.dueAt) : null) : undefined,
      priority: d.priority,
      status: d.status,
      ...(d.status !== undefined ? { completedAt: d.status === 'DONE' ? new Date() : null } : {}),
      contactId: d.contactId,
    });
    const updated = await prisma.task.update({
      where: { id },
      data,
    });
    return NextResponse.json({ ok: true, task: updated });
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

    const row = await prisma.task.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    await prisma.task.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
