export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { getLearnerSessionFromRequest } from '@/lib/server/memberships/learner-auth';

const ProgressInputSchema = z.object({
  lessonId: z.string().min(1),
  completed: z.boolean().default(true),
  watchedSec: z.number().int().min(0).default(0),
  token: z.string().optional(),
});

export async function POST(req: NextRequest): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: 'INVALID_JSON', message: 'Corps JSON invalide.' },
      { status: 400 },
    );
  }

  const parsed = ProgressInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_FAILED', message: 'Données de progression invalides.' },
      { status: 400 },
    );
  }

  // 1. Authentification élève : via Cookie HttpOnly OU fallback via token direct
  let session = await getLearnerSessionFromRequest(req);

  if (!session && parsed.data.token) {
    const enrollment = await prisma.courseEnrollment.findFirst({
      where: { accessToken: parsed.data.token, status: { in: ['ACTIVE', 'COMPLETED'] } },
      select: { id: true, contactId: true, courseId: true, organizationId: true },
    });
    if (enrollment) {
      session = {
        enrollmentId: enrollment.id,
        contactId: enrollment.contactId,
        courseId: enrollment.courseId,
        organizationId: enrollment.organizationId,
      };
    }
  }

  if (!session) {
    return NextResponse.json(
      { error: 'UNAUTHORIZED', message: 'Session élève invalide ou expirée.' },
      { status: 401 },
    );
  }

  // 2. Vérification que la leçon appartient bien à ce cours
  const lesson = await prisma.lesson.findFirst({
    where: {
      id: parsed.data.lessonId,
      module: { courseId: session.courseId },
    },
    select: { id: true, moduleId: true },
  });

  if (!lesson) {
    return NextResponse.json(
      { error: 'LESSON_NOT_FOUND', message: 'Leçon introuvable dans ce cours.' },
      { status: 404 },
    );
  }

  // 3. Upsert de la progression de la leçon
  await prisma.lessonProgress.upsert({
    where: {
      contactId_lessonId: {
        contactId: session.contactId,
        lessonId: lesson.id,
      },
    },
    update: {
      completed: parsed.data.completed,
      watchedSec: parsed.data.watchedSec,
      completedAt: parsed.data.completed ? new Date() : null,
      updatedAt: new Date(),
    },
    create: {
      contactId: session.contactId,
      lessonId: lesson.id,
      completed: parsed.data.completed,
      watchedSec: parsed.data.watchedSec,
      completedAt: parsed.data.completed ? new Date() : null,
    },
  });

  // 4. Calcul de la complétion globale du cours
  const totalLessons = await prisma.lesson.count({
    where: { module: { courseId: session.courseId } },
  });

  const allCourseLessonIds = (
    await prisma.lesson.findMany({
      where: { module: { courseId: session.courseId } },
      select: { id: true },
    })
  ).map((l) => l.id);

  const completedCount = await prisma.lessonProgress.count({
    where: {
      contactId: session.contactId,
      lessonId: { in: allCourseLessonIds },
      completed: true,
    },
  });

  const courseCompleted = totalLessons > 0 && completedCount >= totalLessons;
  const progressPercent = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  if (courseCompleted) {
    await prisma.courseEnrollment.update({
      where: { id: session.enrollmentId },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
      },
    });
  }

  return NextResponse.json({
    ok: true,
    completed: parsed.data.completed,
    courseCompleted,
    progressPercent,
    completedCount,
    totalLessons,
  });
}
