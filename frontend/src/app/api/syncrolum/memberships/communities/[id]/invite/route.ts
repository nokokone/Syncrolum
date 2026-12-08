// POST /api/syncrolum/memberships/communities/[id]/invite — Invite member to community group
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

const InviteToCommunitySchema = z.object({
  email: z.string().trim().email(),
  role: z.enum(['MEMBER', 'MODERATOR', 'ADMIN']).default('MEMBER'),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const group = await prisma.communityGroup.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!group) return jsonError('Groupe communautaire introuvable.', 404);

    const body = await req.json().catch(() => null);
    const parsed = InviteToCommunitySchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    const { email, role } = parsed.data;

    let member = await prisma.portalMember.findFirst({
      where: { organizationId: auth.organizationId, email: email.toLowerCase() },
    });
    if (!member) {
      member = await prisma.portalMember.create({
        data: {
          organizationId: auth.organizationId,
          email: email.toLowerCase(),
          status: 'INVITED',
        },
      });
    }

    const communityMember = await prisma.communityMember.upsert({
      where: {
        groupId_memberId: {
          groupId: group.id,
          memberId: member.id,
        },
      },
      update: { role },
      create: {
        groupId: group.id,
        memberId: member.id,
        role,
        points30d: 0,
      },
      include: {
        member: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
      },
    });

    const portalConfig = await prisma.clientPortalConfig.findUnique({
      where: { organizationId: auth.organizationId },
    });
    const portalSlug = portalConfig?.portalSlug || 'portal';
    const inviteLink = `/portal/${portalSlug}/communities/${group.slug}`;

    return NextResponse.json({
      success: true,
      member: communityMember,
      inviteLink,
    });
  });
}
