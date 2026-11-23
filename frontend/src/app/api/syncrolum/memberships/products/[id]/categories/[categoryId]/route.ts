// PATCH, DELETE /api/syncrolum/memberships/products/[id]/categories/[categoryId]
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../../_helpers';

const UpdateCategorySchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().nullable().optional(),
  order: z.number().int().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; categoryId: string }> }
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id, categoryId } = await params;
    const cat = await prisma.courseCategory.findFirst({
      where: { id: categoryId, courseId: id, course: { organizationId: auth.organizationId } },
    });
    if (!cat) return jsonError('Catégorie introuvable.', 404);

    const body = await req.json().catch(() => null);
    const parsed = UpdateCategorySchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    const updated = await prisma.courseCategory.update({
      where: { id: categoryId },
      data: {
        ...(parsed.data.title ? { title: parsed.data.title } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.order !== undefined ? { order: parsed.data.order } : {}),
      },
    });

    return NextResponse.json({ success: true, category: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; categoryId: string }> }
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id, categoryId } = await params;
    const cat = await prisma.courseCategory.findFirst({
      where: { id: categoryId, courseId: id, course: { organizationId: auth.organizationId } },
    });
    if (!cat) return jsonError('Catégorie introuvable.', 404);

    await prisma.courseCategory.delete({ where: { id: categoryId } });
    return NextResponse.json({ success: true, deletedId: categoryId });
  });
}
