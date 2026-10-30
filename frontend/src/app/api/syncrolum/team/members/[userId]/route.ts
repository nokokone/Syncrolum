// DELETE /api/syncrolum/team/members/[userId] - OWNER-only. Removes a
// teammate from the organization. The owner cannot remove themselves (would
// orphan the org); use the organization-delete flow for that.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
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
    const { userId } = await params;
    if (userId === org.ownerId) return jsonError('CANNOT_REMOVE_OWNER', 400);
    const member = await prisma.organizationMember.findFirst({
      where: { organizationId: auth.organizationId, userId },
      select: { id: true },
    });
    if (!member) return jsonError('NOT_FOUND', 404);
    await prisma.organizationMember.delete({ where: { id: member.id } });
    return NextResponse.json({ ok: true });
  });
}
