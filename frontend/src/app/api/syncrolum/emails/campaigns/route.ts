export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { type Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { compileEmailDesign } from '@/lib/syncrolum/email/design-compiler';

const CreateCampaignSchema = z.object({
  name: z.string().trim().min(1).max(200),
  subject: z.string().trim().min(1).max(300),
  previewText: z.string().max(200).optional().nullable(),
  fromName: z.string().trim().min(1).max(100),
  fromEmail: z.string().email(),
  editorMode: z.enum(['DESIGN', 'CODE']).default('DESIGN'),
  designJson: z.record(z.string(), z.unknown()).optional().nullable(),
  htmlContent: z.string().optional().nullable(),
  abTestConfigJson: z.record(z.string(), z.unknown()).optional().nullable(),
  audienceConfigJson: z.record(z.string(), z.unknown()).default({ type: 'ALL_CONTACTS' }),
  deliveryMode: z.enum(['SEND_NOW', 'SCHEDULE', 'BATCH_DRIP', 'RSS']).default('SEND_NOW'),
  deliveryConfigJson: z.record(z.string(), z.unknown()).optional().nullable(),
  scheduledAt: z.string().datetime().optional().nullable(),
});

export async function GET(req: NextRequest) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');

    const campaigns = await prisma.emailCampaign.findMany({
      where: {
        organizationId: auth.organizationId,
        ...(status && status !== 'ALL' ? { status } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { recipients: true },
        },
      },
    });

    // Agrégation légère des statistiques pour la liste
    const items = await Promise.all(
      campaigns.map(async (camp) => {
        const stats = await prisma.emailCampaignRecipient.groupBy({
          by: ['status'],
          where: { campaignId: camp.id },
          _count: { _all: true },
        });

        const counts: Record<string, number> = {};
        for (const s of stats) {
          counts[s.status] = s._count._all;
        }

        const total = camp._count.recipients;
        const delivered =
          (counts['DELIVERED'] || 0) + (counts['OPENED'] || 0) + (counts['CLICKED'] || 0);
        const opened = counts['OPENED'] || 0;
        const clicked = counts['CLICKED'] || 0;
        const bounced = (counts['SOFT_BOUNCE'] || 0) + (counts['HARD_BOUNCE'] || 0);

        return {
          id: camp.id,
          name: camp.name,
          subject: camp.subject,
          status: camp.status,
          fromName: camp.fromName,
          fromEmail: camp.fromEmail,
          deliveryMode: camp.deliveryMode,
          scheduledAt: camp.scheduledAt ? camp.scheduledAt.toISOString() : null,
          sentAt: camp.sentAt ? camp.sentAt.toISOString() : null,
          createdAt: camp.createdAt.toISOString(),
          stats: {
            total,
            delivered,
            opened,
            clicked,
            bounced,
            openRate: delivered > 0 ? Math.round((opened / delivered) * 100) : 0,
            clickRate: delivered > 0 ? Math.round((clicked / delivered) * 100) : 0,
          },
        };
      }),
    );

    return NextResponse.json({ campaigns: items });
  });
}

export async function POST(req: NextRequest) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateCampaignSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const {
      name,
      subject,
      previewText,
      fromName,
      fromEmail,
      editorMode,
      designJson,
      htmlContent,
      abTestConfigJson,
      audienceConfigJson,
      deliveryMode,
      deliveryConfigJson,
      scheduledAt,
    } = parsed.data;

    let compiledHtml = htmlContent || '';
    if (editorMode === 'DESIGN' && designJson) {
      compiledHtml = compileEmailDesign(
        designJson as unknown as Parameters<typeof compileEmailDesign>[0],
      );
    }

    const campaign = await prisma.emailCampaign.create({
      data: {
        organizationId: auth.organizationId,
        name,
        subject,
        previewText: previewText ?? null,
        fromName,
        fromEmail,
        status: deliveryMode === 'SCHEDULE' && scheduledAt ? 'SCHEDULED' : 'DRAFT',
        editorMode,
        htmlContent: compiledHtml,
        audienceConfigJson: audienceConfigJson as Prisma.InputJsonValue,
        deliveryMode,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        ...(designJson ? { designJson: designJson as Prisma.InputJsonValue } : {}),
        ...(abTestConfigJson
          ? { abTestConfigJson: abTestConfigJson as Prisma.InputJsonValue }
          : {}),
        ...(deliveryConfigJson
          ? { deliveryConfigJson: deliveryConfigJson as Prisma.InputJsonValue }
          : {}),
      },
    });

    return NextResponse.json({ campaign });
  });
}
