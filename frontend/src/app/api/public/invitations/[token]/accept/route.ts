// POST /api/public/invitations/[token]/accept
// Called by a logged-in user to accept a team invitation. Guards:
//   - invitation exists, not accepted, not expired
//   - logged-in user's email matches invitation.email (case-insensitive)
//   - user is not already a member of that organization
// Side effect: creates OrganizationMember with the invitation.role, marks
// the invitation acceptedAt. Both in one transaction.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { verifyCsrf } from '@/lib/server/auth';
import { requireAuth } from '@/lib/server/middleware';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const csrf = verifyCsrf(req);
    if (csrf) return csrf;
    const auth = await requireAuth();
    if (auth instanceof NextResponse) return auth;

    const { token } = await params;
    const invite = await prisma.organizationInvitation.findUnique({
      where: { token },
      select: {
        id: true,
        organizationId: true,
        email: true,
        role: true,
        expiresAt: true,
        acceptedAt: true,
      },
    });
    if (!invite) {
      return NextResponse.json({ error: 'INVITE_NOT_FOUND' }, { status: 404 });
    }
    if (invite.acceptedAt) {
      return NextResponse.json({ error: 'INVITE_ALREADY_ACCEPTED' }, { status: 410 });
    }
    if (invite.expiresAt.getTime() < Date.now()) {
      return NextResponse.json({ error: 'INVITE_EXPIRED' }, { status: 410 });
    }
    const user = await prisma.user.findUnique({
      where: { id: auth.user.sub },
      select: { id: true, email: true },
    });
    if (!user) return NextResponse.json({ error: 'USER_NOT_FOUND' }, { status: 404 });
    if (user.email.toLowerCase() !== invite.email.toLowerCase()) {
      return NextResponse.json({ error: 'WRONG_ACCOUNT' }, { status: 403 });
    }

    // Already a member? Treat as idempotent success and still mark the
    // invitation accepted so it stops showing in the owner's dashboard.
    const existingMember = await prisma.organizationMember.findFirst({
      where: { organizationId: invite.organizationId, userId: user.id },
      select: { id: true },
    });

    await prisma.$transaction(async (tx) => {
      if (!existingMember) {
        await tx.organizationMember.create({
          data: {
            organizationId: invite.organizationId,
            userId: user.id,
            role: invite.role,
          },
        });
      }
      await tx.organizationInvitation.update({
        where: { id: invite.id },
        data: { acceptedAt: new Date() },
      });
    });

    return NextResponse.json({ ok: true, organizationId: invite.organizationId });
  });
}
