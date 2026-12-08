// POST /api/syncrolum/memberships/portal/invite — invite member(s) to the client portal
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { randomBytes } from 'crypto';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const InviteMemberSchema = z.object({
  email: z.string().trim().email(),
  fullName: z.string().trim().max(100).optional(),
  sendEmailNotification: z.boolean().default(true),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = InviteMemberSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('Veuillez renseigner une adresse email valide.', 400);
    }

    const { email, fullName } = parsed.data;
    const token = randomBytes(24).toString('hex');
    const tokenExpiry = new Date(Date.now() + 7 * 24 * 3600 * 1000); // 7 jours

    const contact = await prisma.contact.findFirst({
      where: {
        organizationId: auth.organizationId,
        email: { equals: email, mode: 'insensitive' },
      },
    });

    const member = await prisma.portalMember.upsert({
      where: {
        organizationId_email: {
          organizationId: auth.organizationId,
          email: email.toLowerCase(),
        },
      },
      update: {
        magicToken: token,
        magicTokenExpiry: tokenExpiry,
        status: 'INVITED',
        ...(fullName ? { fullName } : {}),
      },
      create: {
        organizationId: auth.organizationId,
        email: email.toLowerCase(),
        fullName:
          fullName ||
          (contact ? `${contact.firstName || ''} ${contact.lastName || ''}`.trim() : null),
        contactId: contact?.id ?? null,
        magicToken: token,
        magicTokenExpiry: tokenExpiry,
        status: 'INVITED',
      },
    });

    const portalConfig = await prisma.clientPortalConfig.findUnique({
      where: { organizationId: auth.organizationId },
    });
    const slug = portalConfig?.portalSlug || 'portal';
    const invitationUrl = `/portal/${slug}/login?token=${token}`;

    return NextResponse.json({
      success: true,
      member,
      invitationUrl,
    });
  });
}
