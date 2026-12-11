export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';

const UpdateWidgetSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  templateKey: z
    .enum(['CLASSIC_BAR', 'DARK_BAR', 'GRID_CARDS', 'CAROUSEL', 'LIST_FEED'])
    .optional(),
  configJson: z.record(z.string(), z.unknown()).optional(),
  isDefault: z.boolean().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const widget = await prisma.reviewWidget.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!widget) {
      return jsonError('NOT_FOUND', 404);
    }

    const reviews = await prisma.testimonial.findMany({
      where: { organizationId: auth.organizationId, status: 'APPROVED' },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return NextResponse.json({ widget, reviews });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const existing = await prisma.reviewWidget.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!existing) {
      return jsonError('NOT_FOUND', 404);
    }

    const body = await req.json().catch(() => null);
    const parsed = UpdateWidgetSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    if (parsed.data.isDefault) {
      await prisma.reviewWidget.updateMany({
        where: { organizationId: auth.organizationId, id: { not: id } },
        data: { isDefault: false },
      });
    }

    const data: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name;
    if (parsed.data.templateKey !== undefined) data.templateKey = parsed.data.templateKey;
    if (parsed.data.configJson !== undefined) data.configJson = parsed.data.configJson;
    if (parsed.data.isDefault !== undefined) data.isDefault = parsed.data.isDefault;

    const updated = await prisma.reviewWidget.update({
      where: { id },
      data,
    });

    return NextResponse.json({ ok: true, widget: updated });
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
    const existing = await prisma.reviewWidget.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!existing) {
      return jsonError('NOT_FOUND', 404);
    }

    await prisma.reviewWidget.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true, deletedId: id });
  });
}
