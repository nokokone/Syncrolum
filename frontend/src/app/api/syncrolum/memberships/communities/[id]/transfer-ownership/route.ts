// POST /api/syncrolum/memberships/communities/[id]/transfer-ownership
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

const TransferOwnershipSchema = z.object({
  newOwnerEmail: z.string().trim().email(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const group = await prisma.communityGroup.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!group) return jsonError('Groupe communautaire introuvable.', 404);

    const body = await req.json().catch(() => null);
    const parsed = TransferOwnershipSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    const newOwnerEmail = parsed.data.newOwnerEmail.toLowerCase();

    // Trouver ou créer le nouveau propriétaire
    let newOwnerMember = await prisma.portalMember.findFirst({
      where: { organizationId: auth.organizationId, email: newOwnerEmail },
    });
    if (!newOwnerMember) {
      newOwnerMember = await prisma.portalMember.create({
        data: {
          organizationId: auth.organizationId,
          email: newOwnerEmail,
          status: 'ACTIVE',
        },
      });
    }

    // Demote l'ancien propriétaire en ADMIN
    if (group.ownerEmail) {
      const oldOwner = await prisma.portalMember.findFirst({
        where: { organizationId: auth.organizationId, email: group.ownerEmail.toLowerCase() },
      });
      if (oldOwner) {
        await prisma.communityMember.updateMany({
          where: { groupId: group.id, memberId: oldOwner.id },
          data: { role: 'ADMIN' },
        });
      }
    }

    // Promote new owner
    await prisma.communityMember.upsert({
      where: {
        groupId_memberId: {
          groupId: group.id,
          memberId: newOwnerMember.id,
        },
      },
      update: { role: 'OWNER' },
      create: {
        groupId: group.id,
        memberId: newOwnerMember.id,
        role: 'OWNER',
        points30d: 100,
      },
    });

    const updated = await prisma.communityGroup.update({
      where: { id: group.id },
      data: { ownerEmail: newOwnerEmail },
    });

    return NextResponse.json({ success: true, group: updated });
  });
}
