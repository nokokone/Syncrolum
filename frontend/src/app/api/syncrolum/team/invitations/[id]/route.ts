// DELETE /api/syncrolum/team/invitations/[id] - OWNER-only cancel.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const org = await prisma.organization.findUnique({
      where: { id: auth.organizationId },
      select: { ownerId: true },
    });
    if (!org || org.ownerId !== auth.userId) return jsonError('FORBIDDEN', 403);
    const { id } = await params;
    const row = await prisma.organizationInvitation.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    await prisma.organizationInvitation.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
