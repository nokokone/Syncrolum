// POST /api/public/portal/[portalSlug]/courses/[courseId]/comments — Post a public question or comment
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';

const CommentSchema = z.object({
  lessonId: z.string().min(1),
  body: z.string().trim().min(2).max(1000),
  authorName: z.string().trim().max(100).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ portalSlug: string; courseId: string }> },
): Promise<Response> {
  const { portalSlug, courseId } = await params;

  const config = await prisma.clientPortalConfig.findUnique({
    where: { portalSlug },
  });

  if (!config) {
    return NextResponse.json({ error: 'Portail introuvable.' }, { status: 404 });
  }

  const course = await prisma.courseProduct.findFirst({
    where: { id: courseId, organizationId: config.organizationId },
  });

  if (!course) {
    return NextResponse.json({ error: 'Formation introuvable.' }, { status: 404 });
  }

  const json = await req.json().catch(() => null);
  const parsed = CommentSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Commentaire invalide.' }, { status: 400 });
  }

  const { lessonId, body, authorName } = parsed.data;

  // Find or create member
  let member = await prisma.portalMember.findFirst({
    where: { organizationId: config.organizationId },
  });

  if (!member) {
    member = await prisma.portalMember.create({
      data: {
        organizationId: config.organizationId,
        email: `apprenant-${Date.now()}@syncrolum.com`,
        fullName: authorName || 'Apprenant Syncrolum',
        status: 'ACTIVE',
      },
    });
  }

  const comment = await prisma.courseComment.create({
    data: {
      lessonId,
      memberId: member.id,
      body,
      status: 'APPROVED',
    },
    include: {
      lesson: { select: { title: true } },
    },
  });

  return NextResponse.json({
    success: true,
    comment: {
      id: comment.id,
      lessonId: comment.lessonId,
      body: comment.body,
      createdAt: comment.createdAt.toISOString(),
      authorName: authorName || member.fullName || 'Apprenant',
      lessonTitle: comment.lesson?.title,
    },
  });
}
