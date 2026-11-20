export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import {
  createLearnerToken,
  setLearnerCookieOnResponse,
} from '@/lib/server/memberships/learner-auth';

const SessionInputSchema = z.object({
  token: z.string().min(1),
  courseId: z.string().optional(),
  orgSlug: z.string().optional(),
  courseSlug: z.string().optional(),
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

  const parsed = SessionInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_FAILED', message: 'Jeton d’accès requis.' },
      { status: 400 },
    );
  }

  // Recherche de l'inscription active avec ce token
  const enrollment = await prisma.courseEnrollment.findFirst({
    where: {
      accessToken: parsed.data.token,
    },
    include: {
      course: {
        select: {
          id: true,
          slug: true,
          title: true,
          organization: { select: { id: true, slug: true } },
        },
      },
      contact: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
    },
  });

  if (!enrollment) {
    return NextResponse.json(
      { error: 'INVALID_TOKEN', message: 'Jeton d’accès introuvable ou expiré.' },
      { status: 401 },
    );
  }

  if (enrollment.status === 'REVOKED') {
    return NextResponse.json(
      {
        error: 'ACCESS_REVOKED',
        message: 'L’accès à cette formation a été suspendu par votre formateur.',
      },
      { status: 403 },
    );
  }

  // Génération du cookie de session scellé
  const jwt = await createLearnerToken({
    enrollmentId: enrollment.id,
    contactId: enrollment.contactId,
    courseId: enrollment.courseId,
    organizationId: enrollment.organizationId,
  });

  const res = NextResponse.json({
    ok: true,
    enrollment: {
      id: enrollment.id,
      contactId: enrollment.contactId,
      courseId: enrollment.courseId,
      organizationId: enrollment.organizationId,
      contactName:
        [enrollment.contact.firstName, enrollment.contact.lastName].filter(Boolean).join(' ') ||
        'Élève',
      courseTitle: enrollment.course.title,
      courseSlug: enrollment.course.slug,
      orgSlug: enrollment.course.organization.slug,
    },
  });

  setLearnerCookieOnResponse(res, jwt);
  return res;
}
