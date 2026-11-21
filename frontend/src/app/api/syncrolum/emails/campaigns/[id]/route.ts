export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { compileEmailDesign } from '@/lib/syncrolum/email/design-compiler';

const UpdateCampaignSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  subject: z.string().trim().min(1).max(300).optional(),
  previewText: z.string().max(200).optional().nullable(),
  fromName: z.string().trim().min(1).max(100).optional(),
  fromEmail: z.string().email().optional(),
  editorMode: z.enum(['DESIGN', 'CODE']).optional(),
  designJson: z.record(z.string(), z.unknown()).optional().nullable(),
  htmlContent: z.string().optional(),
  abTestConfigJson: z.record(z.string(), z.unknown()).optional().nullable(),
  audienceConfigJson: z.record(z.string(), z.unknown()).optional(),
  deliveryMode: z.enum(['SEND_NOW', 'SCHEDULE', 'BATCH_DRIP', 'RSS']).optional(),
  deliveryConfigJson: z.record(z.string(), z.unknown()).optional().nullable(),
  scheduledAt: z.string().datetime().optional().nullable(),
  status: z.enum(['DRAFT', 'SCHEDULED', 'SENDING', 'SENT', 'PAUSED', 'FAILED']).optional(),
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const campaign = await prisma.emailCampaign.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!campaign) return jsonError('NOT_FOUND', 404);
    return NextResponse.json({ campaign });
  });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const existing = await prisma.emailCampaign.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    const body = await req.json().catch(() => null);
    const parsed = UpdateCampaignSchema.safeParse(body);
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
      status,
    } = parsed.data;

    let finalHtml = htmlContent !== undefined ? htmlContent : existing.htmlContent;
    if (editorMode === 'DESIGN' && designJson) {
      finalHtml = compileEmailDesign(
        designJson as unknown as Parameters<typeof compileEmailDesign>[0],
      );
    }

    const updated = await prisma.emailCampaign.update({
      where: { id },
      data: {
        ...(name ? { name } : {}),
        ...(subject ? { subject } : {}),
        ...(previewText !== undefined ? { previewText } : {}),
        ...(fromName ? { fromName } : {}),
        ...(fromEmail ? { fromEmail } : {}),
        ...(editorMode ? { editorMode } : {}),
        ...(designJson !== undefined
          ? { designJson: designJson ? JSON.parse(JSON.stringify(designJson)) : null }
          : {}),
        ...(finalHtml ? { htmlContent: finalHtml } : {}),
        ...(abTestConfigJson !== undefined
          ? {
              abTestConfigJson: abTestConfigJson
                ? JSON.parse(JSON.stringify(abTestConfigJson))
                : null,
            }
          : {}),
        ...(audienceConfigJson
          ? { audienceConfigJson: JSON.parse(JSON.stringify(audienceConfigJson)) }
          : {}),
        ...(deliveryMode ? { deliveryMode } : {}),
        ...(deliveryConfigJson !== undefined
          ? {
              deliveryConfigJson: deliveryConfigJson
                ? JSON.parse(JSON.stringify(deliveryConfigJson))
                : null,
            }
          : {}),
        ...(scheduledAt !== undefined
          ? { scheduledAt: scheduledAt ? new Date(scheduledAt) : null }
          : {}),
        ...(status ? { status } : {}),
      },
    });

    return NextResponse.json({ campaign: updated });
  });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const existing = await prisma.emailCampaign.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    await prisma.emailCampaign.delete({ where: { id } });
    return NextResponse.json({ success: true });
  });
}
