// POST, DELETE /api/syncrolum/memberships/products/[id]/categories
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

const CreateCategorySchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().optional(),
  parentId: z.string().trim().nullable().optional(),
  order: z.number().int().default(0),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const product = await prisma.courseProduct.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!product) return jsonError('Formation introuvable.', 404);

    const body = await req.json().catch(() => null);
    const parsed = CreateCategorySchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    const category = await prisma.courseCategory.create({
      data: {
        courseId: product.id,
        title: parsed.data.title,
        description: parsed.data.description || null,
        parentId: parsed.data.parentId || null,
        order: parsed.data.order,
      },
    });

    return NextResponse.json({ success: true, category });
  });
}
