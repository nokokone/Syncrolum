// GET, POST, PATCH /api/syncrolum/memberships/products/[id]/lessons/[lessonId]/comments
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../../../_helpers';

const PostCommentSchema = z.object({
  body: z.string().trim().min(1).max(2000),
  parentId: z.string().trim().nullable().optional(),
  memberEmail: z.string().trim().email().optional(),
});

const ModerateCommentSchema = z.object({
  commentId: z.string().trim().min(1),
  status: z.enum(['APPROVED', 'PENDING', 'SPAM']),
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
    const comments = await prisma.courseComment.findMany({
      where: {
        lessonId,
        lesson: { courseId: id, course: { organizationId: auth.organizationId } },
        parentId: null,
      },
      include: {
        member: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
        replies: {
          include: {
            member: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ comments });
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; lessonId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id, lessonId } = await params;
    const lesson = await prisma.courseLesson.findFirst({
      where: { id: lessonId, courseId: id, course: { organizationId: auth.organizationId } },
    });
    if (!lesson) return jsonError('Leçon introuvable.', 404);

    const body = await req.json().catch(() => null);
    const parsed = PostCommentSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    // Trouver ou créer l'auteur (admin ou membre portail)
    const adminUser = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { email: true, name: true },
    });

    let member = await prisma.portalMember.findFirst({
      where: {
        organizationId: auth.organizationId,
        email: parsed.data.memberEmail || adminUser?.email || 'admin@syncrolum.com',
      },
    });

    if (!member) {
      member = await prisma.portalMember.create({
        data: {
          organizationId: auth.organizationId,
          email: adminUser?.email || 'admin@syncrolum.com',
          fullName: adminUser?.name || 'Administrateur',
          status: 'ACTIVE',
        },
      });
    }

    const comment = await prisma.courseComment.create({
      data: {
        lessonId: lesson.id,
        memberId: member.id,
        parentId: parsed.data.parentId || null,
        body: parsed.data.body,
        status: 'APPROVED',
      },
      include: {
        member: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
      },
    });

    return NextResponse.json({ success: true, comment });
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
    const body = await req.json().catch(() => null);
    const parsed = ModerateCommentSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    const comment = await prisma.courseComment.findFirst({
      where: {
        id: parsed.data.commentId,
        lessonId,
        lesson: { courseId: id, course: { organizationId: auth.organizationId } },
      },
    });
    if (!comment) return jsonError('Commentaire introuvable.', 404);

    const updated = await prisma.courseComment.update({
      where: { id: parsed.data.commentId },
      data: { status: parsed.data.status },
    });

    return NextResponse.json({ success: true, comment: updated });
  });
}
