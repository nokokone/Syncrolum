// GET /api/syncrolum/team - list members + pending invitations for the
// caller's current organization. Open to any member of the org (not just
// owners) so teammates can see who's on the team.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../_helpers';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const [org, members, invitations, subAccounts] = await Promise.all([
      prisma.organization.findUnique({
        where: { id: auth.organizationId },
        select: { ownerId: true, kind: true },
      }),
      prisma.organizationMember.findMany({
        where: { organizationId: auth.organizationId },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          role: true,
          allowedSubAccountIds: true,
          createdAt: true,
          user: { select: { id: true, email: true, name: true } },
        },
      }),
      prisma.organizationInvitation.findMany({
        where: { organizationId: auth.organizationId, acceptedAt: null },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          role: true,
          expiresAt: true,
          createdAt: true,
        },
      }),
      prisma.organization
        .findMany({
          where: {
            parentOrganizationId: auth.organizationId,
            kind: 'SUB_ACCOUNT',
          },
          orderBy: { name: 'asc' },
          select: { id: true, name: true },
        })
        .catch(() => []),
    ]);

    const ownerId = org?.ownerId ?? '';
    return NextResponse.json({
      ownerId,
      isAgency: org?.kind === 'PRIMARY' && subAccounts.length > 0,
      subAccounts,
      members: members.map((m) => ({
        id: m.user.id,
        email: m.user.email,
        name: m.user.name,
        role: m.user.id === ownerId ? 'OWNER' : m.role,
        allowedSubAccountIds: m.allowedSubAccountIds,
        joinedAt: m.createdAt,
      })),
      invitations,
    });
  });
}
