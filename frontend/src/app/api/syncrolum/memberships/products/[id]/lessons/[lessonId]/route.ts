// GET, PATCH, DELETE /api/syncrolum/memberships/products/[id]/lessons/[lessonId]
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../../_helpers';

const UpdateLessonSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  contentType: z.enum(['VIDEO', 'AUDIO', 'ARTICLE', 'ASSESSMENT']).optional(),
  videoUrl: z.string().trim().nullable().optional(),
  audioUrl: z.string().trim().nullable().optional(),
  thumbnailUrl: z.string().trim().nullable().optional(),
  bodyHtml: z.string().trim().nullable().optional(),
  attachmentsJson: z.any().optional(),
  assessmentJson: z.any().optional(),
  published: z.boolean().optional(),
  order: z.number().int().optional(),
  categoryId: z.string().trim().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; lessonId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id, lessonId } = await params;
    const lesson = await prisma.courseLesson.findFirst({
      where: {
        id: lessonId,
        courseId: id,
        course: { organizationId: auth.organizationId },
      },
      include: {
        category: { select: { id: true, title: true } },
        comments: {
          include: {
            member: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
            replies: {
              include: {
                member: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { progresses: true } },
      },
    });

    if (!lesson) return jsonError('Leçon introuvable.', 404);
    return NextResponse.json({ lesson });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; lessonId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id, lessonId } = await params;
    const existing = await prisma.courseLesson.findFirst({
      where: {
        id: lessonId,
        courseId: id,
        course: { organizationId: auth.organizationId },
      },
    });
    if (!existing) return jsonError('Leçon introuvable.', 404);

    const body = await req.json().catch(() => null);
    const parsed = UpdateLessonSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    const updated = await prisma.courseLesson.update({
      where: { id: lessonId },
      data: {
        ...(parsed.data.title ? { title: parsed.data.title } : {}),
        ...(parsed.data.slug ? { slug: parsed.data.slug } : {}),
        ...(parsed.data.contentType ? { contentType: parsed.data.contentType } : {}),
        ...(parsed.data.videoUrl !== undefined ? { videoUrl: parsed.data.videoUrl } : {}),
        ...(parsed.data.audioUrl !== undefined ? { audioUrl: parsed.data.audioUrl } : {}),
        ...(parsed.data.thumbnailUrl !== undefined
          ? { thumbnailUrl: parsed.data.thumbnailUrl }
          : {}),
        ...(parsed.data.bodyHtml !== undefined ? { bodyHtml: parsed.data.bodyHtml } : {}),
        ...(parsed.data.attachmentsJson !== undefined
          ? { attachmentsJson: parsed.data.attachmentsJson }
          : {}),
        ...(parsed.data.assessmentJson !== undefined
          ? { assessmentJson: parsed.data.assessmentJson }
          : {}),
        ...(parsed.data.published !== undefined ? { published: parsed.data.published } : {}),
        ...(parsed.data.order !== undefined ? { order: parsed.data.order } : {}),
        ...(parsed.data.categoryId ? { categoryId: parsed.data.categoryId } : {}),
      },
    });

    return NextResponse.json({ success: true, lesson: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; lessonId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id, lessonId } = await params;
    const existing = await prisma.courseLesson.findFirst({
      where: {
        id: lessonId,
        courseId: id,
        course: { organizationId: auth.organizationId },
      },
    });
    if (!existing) return jsonError('Leçon introuvable.', 404);

    await prisma.courseLesson.delete({ where: { id: lessonId } });
    return NextResponse.json({ success: true, deletedId: lessonId });
  });
}
