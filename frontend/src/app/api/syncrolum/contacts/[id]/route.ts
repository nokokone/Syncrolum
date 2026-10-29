// PATCH  /api/syncrolum/contacts/[id]  — update
// DELETE /api/syncrolum/contacts/[id]  — delete
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError, pickDefined } from '../../_helpers';

const PatchBody = z.object({
  firstName: z.string().trim().max(120).nullable().optional(),
  lastName: z.string().trim().max(120).nullable().optional(),
  email: z.string().trim().toLowerCase().email().max(200).nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  company: z.string().trim().max(200).nullable().optional(),
  jobTitle: z.string().trim().max(200).nullable().optional(),
  stage: z.enum(['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED']).optional(),
  notes: z.string().max(5000).nullable().optional(),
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

    const row = await prisma.contact.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    const updated = await prisma.contact.update({ where: { id }, data: pickDefined(parsed.data) });
    return NextResponse.json({ ok: true, contact: updated });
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

    const row = await prisma.contact.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    await prisma.contact.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
