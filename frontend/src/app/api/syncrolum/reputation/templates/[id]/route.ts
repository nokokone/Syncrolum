export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';

const UpdateTemplateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  subject: z.string().trim().max(200).optional().nullable(),
  bodyHtml: z.string().trim().min(5).max(10000).optional(),
  status: z.enum(['LIVE', 'DRAFT']).optional(),
  isDefault: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const existing = await prisma.reputationTemplate.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!existing) {
      return jsonError('NOT_FOUND', 404);
    }

    const body = await req.json().catch(() => null);
    const parsed = UpdateTemplateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    if (parsed.data.isDefault) {
      await prisma.reputationTemplate.updateMany({
        where: {
          organizationId: auth.organizationId,
          channel: existing.channel,
          id: { not: id },
        },
        data: { isDefault: false },
      });
    }

    const updated = await prisma.reputationTemplate.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.subject !== undefined ? { subject: parsed.data.subject } : {}),
        ...(parsed.data.bodyHtml !== undefined ? { bodyHtml: parsed.data.bodyHtml } : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
        ...(parsed.data.isDefault !== undefined ? { isDefault: parsed.data.isDefault } : {}),
      },
    });

    return NextResponse.json({ ok: true, template: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const existing = await prisma.reputationTemplate.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!existing) {
      return jsonError('NOT_FOUND', 404);
    }

    await prisma.reputationTemplate.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true, deletedId: id });
  });
}
