// POST /api/syncrolum/memberships/portal/magic-link — generate secure magic link for a member
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { randomBytes } from 'crypto';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const MagicLinkSchema = z.object({
  email: z.string().trim().email(),
  fullName: z.string().trim().max(100).optional(),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = MagicLinkSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('Adresse email invalide.', 400);
    }

    const { email, fullName } = parsed.data;
    const token = randomBytes(24).toString('hex');
    const tokenExpiry = new Date(Date.now() + 48 * 3600 * 1000); // 48 heures

    // Trouver ou créer le membre portail
    let member = await prisma.portalMember.findUnique({
      where: {
        organizationId_email: {
          organizationId: auth.organizationId,
          email: email.toLowerCase(),
        },
      },
    });

    if (!member) {
      // Trouver un contact correspondant si existant
      const contact = await prisma.contact.findFirst({
        where: {
          organizationId: auth.organizationId,
          email: { equals: email, mode: 'insensitive' },
        },
      });

      member = await prisma.portalMember.create({
        data: {
          organizationId: auth.organizationId,
          email: email.toLowerCase(),
          fullName:
            fullName ||
            (contact ? `${contact.firstName || ''} ${contact.lastName || ''}`.trim() : null),
          contactId: contact?.id ?? null,
          magicToken: token,
          magicTokenExpiry: tokenExpiry,
          status: 'ACTIVE',
        },
      });
    } else {
      member = await prisma.portalMember.update({
        where: { id: member.id },
        data: {
          magicToken: token,
          magicTokenExpiry: tokenExpiry,
          ...(fullName && !member.fullName ? { fullName } : {}),
        },
      });
    }

    const portalConfig = await prisma.clientPortalConfig.findUnique({
      where: { organizationId: auth.organizationId },
    });
    const slug = portalConfig?.portalSlug || 'portal';
    const magicLink = `/portal/${slug}/login?token=${token}`;

    return NextResponse.json({
      success: true,
      email: member.email,
      magicToken: token,
      magicLink,
      expiresAt: tokenExpiry.toISOString(),
    });
  });
}
