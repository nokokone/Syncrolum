// GET, PATCH, DELETE /api/syncrolum/memberships/credentials/templates/[id]
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

const UpdateTemplateSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().nullable().optional(),
  courseId: z.string().trim().nullable().optional(),
  canvasJson: z.any().optional(),
  bgImageUrl: z.string().trim().nullable().optional(),
  badgeIconUrl: z.string().trim().nullable().optional(),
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
    const template = await prisma.credentialTemplate.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        course: { select: { id: true, title: true, slug: true, instructorName: true } },
      },
    });

    if (!template) return jsonError('Modèle introuvable.', 404);
    return NextResponse.json({ template });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const existing = await prisma.credentialTemplate.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('Modèle introuvable.', 404);

    const body = await req.json().catch(() => null);
    const parsed = UpdateTemplateSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    const updated = await prisma.credentialTemplate.update({
      where: { id },
      data: {
        ...(parsed.data.title ? { title: parsed.data.title } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.courseId !== undefined ? { courseId: parsed.data.courseId } : {}),
        ...(parsed.data.canvasJson !== undefined ? { canvasJson: parsed.data.canvasJson } : {}),
        ...(parsed.data.bgImageUrl !== undefined ? { bgImageUrl: parsed.data.bgImageUrl } : {}),
        ...(parsed.data.badgeIconUrl !== undefined
          ? { badgeIconUrl: parsed.data.badgeIconUrl }
          : {}),
      },
    });

    return NextResponse.json({ success: true, template: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const existing = await prisma.credentialTemplate.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('Modèle introuvable.', 404);

    await prisma.credentialTemplate.delete({ where: { id } });
    return NextResponse.json({ success: true, deletedId: id });
  });
}
