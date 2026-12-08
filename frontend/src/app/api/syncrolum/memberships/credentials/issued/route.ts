// GET, POST /api/syncrolum/memberships/credentials/issued
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { randomBytes } from 'crypto';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const IssueCredentialSchema = z.object({
  templateId: z.string().trim().min(1),
  memberId: z.string().trim().optional(),
  email: z.string().trim().email().optional(),
  recipientName: z.string().trim().min(1).max(100),
  courseTitle: z.string().trim().optional(),
  metadataJson: z.any().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search')?.trim().toLowerCase();
    const type = searchParams.get('type');

    const issued = await prisma.issuedCredential.findMany({
      where: {
        organizationId: auth.organizationId,
        ...(type ? { template: { type } } : {}),
        ...(search
          ? {
              OR: [
                { recipientName: { contains: search, mode: 'insensitive' } },
                { verificationCode: { contains: search, mode: 'insensitive' } },
                { courseTitle: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        template: { select: { id: true, title: true, type: true } },
        member: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
      },
      orderBy: { issuedAt: 'desc' },
      take: 100,
    });

    return NextResponse.json({ issued });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = IssueCredentialSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    const template = await prisma.credentialTemplate.findFirst({
      where: { id: parsed.data.templateId, organizationId: auth.organizationId },
      include: { course: true },
    });
    if (!template) return jsonError('Modèle introuvable.', 404);

    let memberId = parsed.data.memberId;
    if (!memberId) {
      const email = (parsed.data.email || 'apprenant@syncrolum.com').toLowerCase();
      let member = await prisma.portalMember.findFirst({
        where: { organizationId: auth.organizationId, email },
      });
      if (!member) {
        member = await prisma.portalMember.create({
          data: {
            organizationId: auth.organizationId,
            email,
            fullName: parsed.data.recipientName,
            status: 'ACTIVE',
          },
        });
      }
      memberId = member.id;
    }

    const randomSuffix = randomBytes(4).toString('hex').toUpperCase();
    const verificationCode = `SYNC-${Date.now().toString(36).toUpperCase()}-${randomSuffix}`;

    const issued = await prisma.issuedCredential.create({
      data: {
        organizationId: auth.organizationId,
        templateId: template.id,
        memberId,
        recipientName: parsed.data.recipientName,
        courseTitle: parsed.data.courseTitle || template.course?.title || template.title,
        verificationCode,
        metadataJson: parsed.data.metadataJson || {},
      },
      include: {
        template: true,
        member: true,
      },
    });

    const verifyUrl = `/verify/${verificationCode}`;

    return NextResponse.json({ success: true, issued, verifyUrl });
  });
}
