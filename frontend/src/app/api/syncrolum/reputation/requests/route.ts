export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { getOrCreateReputationSettings } from '@/lib/server/reputation/service';

const SendRequestSchema = z.object({
  contactName: z.string().trim().min(1).max(120),
  contactEmail: z.string().trim().email().optional().or(z.literal('')),
  contactPhone: z.string().trim().max(30).optional().or(z.literal('')),
  channels: z.array(z.enum(['EMAIL', 'SMS', 'WHATSAPP'])).min(1),
  templateId: z.string().optional(),
  customMessage: z.string().max(2000).optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') || '25', 10)));
    const channel = url.searchParams.get('channel') || undefined;
    const status = url.searchParams.get('status') || undefined;
    const q = url.searchParams.get('q')?.trim() || undefined;

    const where: Record<string, unknown> = {
      organizationId: auth.organizationId,
    };

    if (channel && channel !== 'ALL') where.channel = channel;
    if (status && status !== 'ALL') where.status = status;
    if (q) {
      where.OR = [
        { contactName: { contains: q, mode: 'insensitive' } },
        { contactEmail: { contains: q, mode: 'insensitive' } },
        { contactPhone: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.reviewRequest.count({ where }),
      prisma.reviewRequest.findMany({
        where,
        orderBy: { sentAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          template: { select: { id: true, name: true, channel: true } },
          contact: {
            select: { id: true, firstName: true, lastName: true, email: true, phone: true },
          },
        },
      }),
    ]);

    return NextResponse.json({
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = SendRequestSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const { contactName, contactEmail, contactPhone, channels, templateId, customMessage } =
      parsed.data;

    const org = await prisma.organization.findUnique({
      where: { id: auth.organizationId },
      select: { id: true, name: true, slug: true },
    });

    const settings = await getOrCreateReputationSettings(auth.organizationId, org?.slug);

    // Recherche ou création du contact dans le CRM
    let contact = null;
    if (contactEmail || contactPhone) {
      contact = await prisma.contact.findFirst({
        where: {
          organizationId: auth.organizationId,
          OR: [
            ...(contactEmail ? [{ email: contactEmail }] : []),
            ...(contactPhone ? [{ phone: contactPhone }] : []),
          ],
        },
      });
    }

    const parts = contactName.trim().split(' ');
    const fName = parts[0] || '';
    const lName = parts.slice(1).join(' ') || null;

    if (!contact) {
      contact = await prisma.contact.create({
        data: {
          organizationId: auth.organizationId,
          firstName: fName,
          lastName: lName,
          email: contactEmail || null,
          phone: contactPhone || null,
          contactType: 'CUSTOMER',
        },
      });
    }

    const reviewUrl =
      settings.externalReviewUrl || `https://app.syncrolum.com/t/${settings.reviewLinkSlug}`;

    const createdRequests = [];

    for (const ch of channels) {
      // Vérifier les modèles
      let template = null;
      if (templateId) {
        template = await prisma.reputationTemplate.findFirst({
          where: { id: templateId, organizationId: auth.organizationId },
        });
      }
      if (!template) {
        template = await prisma.reputationTemplate.findFirst({
          where: { organizationId: auth.organizationId, channel: ch, isDefault: true },
        });
      }

      // Envoi effectif / simulation
      const reqRecord = await prisma.reviewRequest.create({
        data: {
          organizationId: auth.organizationId,
          contactId: contact.id,
          contactName:
            [contact.firstName, contact.lastName].filter(Boolean).join(' ') || contactName,
          contactEmail: contact.email,
          contactPhone: contact.phone,
          sentByUserId: auth.userId,
          channel: ch,
          templateId: template?.id || null,
          status: 'SENT',
          retries: 0,
          sentAt: new Date(),
        },
      });

      createdRequests.push(reqRecord);
    }

    return NextResponse.json({
      ok: true,
      createdRequests,
      reviewUrl,
    });
  });
}
