// POST /api/syncrolum/memberships/products/[id]/lessons — create lesson in a category
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

const CreateLessonSchema = z.object({
  categoryId: z.string().trim().min(1),
  title: z.string().trim().min(1).max(120),
  contentType: z.enum(['VIDEO', 'AUDIO', 'ARTICLE', 'ASSESSMENT']).default('VIDEO'),
  videoUrl: z.string().trim().nullable().optional(),
  audioUrl: z.string().trim().nullable().optional(),
  thumbnailUrl: z.string().trim().nullable().optional(),
  bodyHtml: z.string().trim().nullable().optional(),
  order: z.number().int().default(0),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const product = await prisma.courseProduct.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!product) return jsonError('Formation introuvable.', 404);

    const body = await req.json().catch(() => null);
    const parsed = CreateLessonSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    const category = await prisma.courseCategory.findFirst({
      where: { id: parsed.data.categoryId, courseId: product.id },
    });
    if (!category) return jsonError('Catégorie introuvable pour ce cours.', 404);

    const baseSlug = slugify(parsed.data.title) || 'nouvelle-lecon';
    const lesson = await prisma.courseLesson.create({
      data: {
        courseId: product.id,
        categoryId: category.id,
        title: parsed.data.title,
        slug: `${baseSlug}-${Date.now().toString().slice(-4)}`,
        contentType: parsed.data.contentType,
        videoUrl: parsed.data.videoUrl || null,
        audioUrl: parsed.data.audioUrl || null,
        thumbnailUrl: parsed.data.thumbnailUrl || null,
        bodyHtml: parsed.data.bodyHtml || null,
        order: parsed.data.order,
        published: true,
      },
    });

    return NextResponse.json({ success: true, lesson });
  });
}
