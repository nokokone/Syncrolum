// POST /api/public/portal/[portalSlug]/courses/[courseId]/progress — Record lesson completion
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';

const ProgressSchema = z.object({
  lessonId: z.string().min(1),
  completed: z.boolean().default(true),
  quizScore: z.number().optional(),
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

  const body = await req.json().catch(() => null);
  const parsed = ProgressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Données invalides' }, { status: 400 });
  }

  const { lessonId, completed, quizScore } = parsed.data;

  // Find or create anonymous / demo learner member for this portal if no auth cookie
  let member = await prisma.portalMember.findFirst({
    where: { organizationId: config.organizationId },
  });

  if (!member) {
    member = await prisma.portalMember.create({
      data: {
        organizationId: config.organizationId,
        email: `apprenant-${Date.now()}@syncrolum-academy.com`,
        fullName: 'Apprenant Invité',
        status: 'ACTIVE',
      },
    });
  }

  const progress = await prisma.courseProgress.upsert({
    where: {
      memberId_lessonId: {
        memberId: member.id,
        lessonId,
      },
    },
    update: {
      completed,
      completedAt: completed ? new Date() : null,
      quizScore: quizScore ?? null,
    },
    create: {
      memberId: member.id,
      courseId: course.id,
      lessonId,
      completed,
      completedAt: completed ? new Date() : null,
      quizScore: quizScore ?? null,
    },
  });

  return NextResponse.json({ success: true, progress });
}
