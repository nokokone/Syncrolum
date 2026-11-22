// POST /api/syncrolum/launchpad/invite-team
// Batch invites team members for the current organization
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import crypto from 'crypto';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const InviteBody = z.object({
  emails: z.array(z.string().email('Format email invalide')).min(1, 'Au moins un email est requis'),
  role: z.enum(['ADMIN', 'MEMBER']).default('MEMBER'),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = InviteBody.safeParse(json);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const { emails, role } = parsed.data;
    const orgId = auth.organizationId;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const created = await Promise.all(
      emails.map(async (email) => {
        const token = crypto.randomBytes(32).toString('hex');
        return prisma.teamInvitation.create({
          data: {
            organizationId: orgId,
            email: email.toLowerCase().trim(),
            role,
            token,
            status: 'PENDING',
            invitedById: auth.userId,
            expiresAt,
          },
        });
      }),
    );

    return NextResponse.json({
      ok: true,
      createdCount: created.length,
      invitations: created.map((i) => ({
        id: i.id,
        email: i.email,
        role: i.role,
        status: i.status,
      })),
    });
  });
}
