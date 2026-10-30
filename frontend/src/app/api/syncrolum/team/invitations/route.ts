// POST /api/syncrolum/team/invitations - OWNER-only. Create an invitation
// row + enqueue the invite email in the outbox (same tx as the DB write so
// a failed insert doesn't send an orphan email).
export const runtime = 'nodejs';

import { randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { enqueueOutbox } from '@/lib/server/outbox';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const INVITE_TTL_DAYS = 7;

const Body = z.object({
  email: z.string().trim().email().toLowerCase(),
  role: z.enum(['MEMBER', 'ADMIN']).optional(),
});

function appBaseUrl(req: NextRequest): string {
  // Prefer the explicit public URL env; fall back to the request origin so
  // Preview deployments on *.vercel.app issue the correct accept link.
  const explicit =
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.APP_URL ??
    process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (explicit) return explicit.startsWith('http') ? explicit : `https://${explicit}`;
  const proto = req.headers.get('x-forwarded-proto') ?? 'https';
  const host = req.headers.get('host') ?? 'www.syncrolum.com';
  return `${proto}://${host}`;
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    // Only OWNER may invite in this MVP.
    const org = await prisma.organization.findUnique({
      where: { id: auth.organizationId },
      select: { id: true, ownerId: true, name: true },
    });
    if (!org) return jsonError('NOT_FOUND', 404);
    if (org.ownerId !== auth.userId) return jsonError('FORBIDDEN', 403);

    const json = await req.json().catch(() => null);
    const parsed = Body.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const { email, role = 'MEMBER' } = parsed.data;

    // Refuse inviting an existing member of this org (resolved by email).
    const existingMember = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        memberships: {
          where: { organizationId: org.id },
          select: { id: true },
        },
      },
    });
    if (existingMember && existingMember.memberships.length > 0) {
      return jsonError('ALREADY_MEMBER', 409);
    }

    // Refuse duplicate pending invite for the same email.
    const existingInvite = await prisma.organizationInvitation.findFirst({
      where: { organizationId: org.id, email, acceptedAt: null },
      select: { id: true },
    });
    if (existingInvite) return jsonError('ALREADY_INVITED', 409);

    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000);
    const base = appBaseUrl(req);
    const acceptUrl = `${base}/fr/accept-invite/${token}`;

    // Owner's display name for the email body
    const inviter = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { name: true, email: true },
    });
    const inviterName = inviter?.name ?? inviter?.email ?? 'Un collaborateur';

    const invitation = await prisma.$transaction(async (tx) => {
      const row = await tx.organizationInvitation.create({
        data: {
          organizationId: org.id,
          email,
          role,
          token,
          expiresAt,
          invitedByUserId: auth.userId,
        },
      });
      await enqueueOutbox(tx, {
        kind: 'email.team_invitation',
        payload: {
          to: email,
          organizationName: org.name,
          inviterName,
          acceptUrl,
          expiresAt: expiresAt.toISOString(),
        },
      });
      return row;
    });

    return NextResponse.json(
      {
        ok: true,
        invitation: {
          id: invitation.id,
          email: invitation.email,
          role: invitation.role,
          expiresAt: invitation.expiresAt,
        },
      },
      { status: 201 },
    );
  });
}
