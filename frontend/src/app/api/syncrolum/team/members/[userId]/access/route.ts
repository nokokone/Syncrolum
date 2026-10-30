// PATCH /api/syncrolum/team/members/[userId]/access
//
// Agency OWNER updates a teammate's granular sub-account access list.
// Only the agency OWNER can call this (not even ADMIN - restricting access
// is the owner's call). The payload lists sub-account ids the user may
// access; ids that aren't actually children of the agency root are
// silently dropped to prevent cross-tenant privilege escalation.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

const PatchBody = z.object({
  allowedSubAccountIds: z.array(z.string().min(1).max(60)).max(100),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { userId } = await params;
    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    // The caller's current org must be a PRIMARY org they own.
    const org = await prisma.organization.findUnique({
      where: { id: auth.organizationId },
      select: { kind: true, ownerId: true },
    });
    if (!org || org.kind !== 'PRIMARY' || org.ownerId !== auth.userId) {
      return jsonError('FORBIDDEN', 403);
    }

    const membership = await prisma.organizationMember.findFirst({
      where: { organizationId: auth.organizationId, userId },
      select: { id: true },
    });
    if (!membership) return jsonError('MEMBER_NOT_FOUND', 404);

    // Only keep ids that are actual children of this org (never cross-tenant).
    const validSubs = await prisma.organization.findMany({
      where: {
        id: { in: parsed.data.allowedSubAccountIds },
        parentOrganizationId: auth.organizationId,
        kind: 'SUB_ACCOUNT',
      },
      select: { id: true },
    });
    const validIds = validSubs.map((s) => s.id);

    await prisma.organizationMember.update({
      where: { id: membership.id },
      data: { allowedSubAccountIds: validIds },
    });

    return NextResponse.json({ ok: true, allowedSubAccountIds: validIds });
  });
}
