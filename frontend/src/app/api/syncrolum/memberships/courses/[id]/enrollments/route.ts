export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import crypto from 'node:crypto';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const EnrollContactSchema = z.object({
  contactId: z.string().min(1),
});

const ManageEnrollmentSchema = z.object({
  enrollmentId: z.string().optional(),
  contactId: z.string().optional(),
  status: z.enum(['ACTIVE', 'REVOKED', 'COMPLETED']).optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const course = await prisma.course.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        organization: { select: { slug: true } },
        modules: {
          select: {
            lessons: { select: { id: true } },
          },
        },
      },
    });

    if (!course) {
      return NextResponse.json(
        { error: 'NOT_FOUND', message: 'Formation introuvable.' },
        { status: 404 },
      );
    }

    const allLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
    const totalLessons = allLessonIds.length;

    const enrollments = await prisma.courseEnrollment.findMany({
      where: { courseId: course.id, organizationId: auth.organizationId },
      include: {
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Récupérer la progression pour chacun des contacts inscrits
    const contactIds = enrollments.map((e) => e.contactId);
    const progressRecords = await prisma.lessonProgress.findMany({
      where: {
        contactId: { in: contactIds },
        lessonId: { in: allLessonIds },
        completed: true,
      },
      select: { contactId: true },
    });

    const completedCountsByContact = progressRecords.reduce<Record<string, number>>((acc, p) => {
      acc[p.contactId] = (acc[p.contactId] || 0) + 1;
      return acc;
    }, {});

    const publicUrl =
      process.env.NEXT_PUBLIC_APP_URL || process.env.PUBLIC_URL || 'http://localhost:3000';

    const enriched = enrollments.map((e) => {
      const completedCount = completedCountsByContact[e.contactId] || 0;
      const progressPercent =
        totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;
      const magicLink = `${publicUrl}/m/${course.organization.slug}/${course.slug}?token=${e.accessToken}`;

      return {
        id: e.id,
        courseId: e.courseId,
        contactId: e.contactId,
        status: e.status,
        accessToken: e.accessToken,
        completedAt: e.completedAt?.toISOString() || null,
        createdAt: e.createdAt.toISOString(),
        contact: e.contact,
        progressPercent,
        completedLessons: completedCount,
        totalLessons,
        magicLink,
      };
    });

    return NextResponse.json({ enrollments: enriched });
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const course = await prisma.course.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        organization: { select: { slug: true } },
      },
    });

    if (!course) {
      return NextResponse.json(
        { error: 'NOT_FOUND', message: 'Formation introuvable.' },
        { status: 404 },
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'INVALID_JSON', message: 'Corps JSON invalide.' },
        { status: 400 },
      );
    }

    const parsed = EnrollContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'VALIDATION_FAILED',
          message: 'Identifiant du contact manquant ou invalide.',
          details: parsed.error.issues,
        },
        { status: 400 },
      );
    }

    const contact = await prisma.contact.findFirst({
      where: { id: parsed.data.contactId, organizationId: auth.organizationId },
      select: { id: true, firstName: true, lastName: true, phone: true },
    });

    if (!contact) {
      return NextResponse.json(
        { error: 'CONTACT_NOT_FOUND', message: 'Le contact spécifié est introuvable.' },
        { status: 404 },
      );
    }

    // Upsert CourseEnrollment
    const token = crypto.randomUUID();
    const enrollment = await prisma.courseEnrollment.upsert({
      where: {
        courseId_contactId: {
          courseId: course.id,
          contactId: contact.id,
        },
      },
      update: {
        status: 'ACTIVE',
      },
      create: {
        organizationId: auth.organizationId,
        courseId: course.id,
        contactId: contact.id,
        accessToken: token,
        status: 'ACTIVE',
      },
    });

    const publicUrl =
      process.env.NEXT_PUBLIC_APP_URL || process.env.PUBLIC_URL || 'http://localhost:3000';
    const magicLink = `${publicUrl}/m/${course.organization.slug}/${course.slug}?token=${enrollment.accessToken}`;

    return NextResponse.json({ enrollment, magicLink }, { status: 201 });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'INVALID_JSON', message: 'Corps JSON invalide.' },
        { status: 400 },
      );
    }

    const parsed = ManageEnrollmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'VALIDATION_FAILED',
          message: 'Paramètres invalides.',
          details: parsed.error.issues,
        },
        { status: 400 },
      );
    }

    const { enrollmentId, contactId, status = 'REVOKED' } = parsed.data;

    if (!enrollmentId && !contactId) {
      return NextResponse.json(
        { error: 'ENROLLMENT_IDENTIFIER_REQUIRED', message: 'enrollmentId ou contactId requis.' },
        { status: 400 },
      );
    }

    if (enrollmentId) {
      await prisma.courseEnrollment.updateMany({
        where: { id: enrollmentId, organizationId: auth.organizationId, courseId: id },
        data: { status },
      });
    } else if (contactId) {
      await prisma.courseEnrollment.updateMany({
        where: { courseId: id, contactId, organizationId: auth.organizationId },
        data: { status },
      });
    }

    return NextResponse.json({ ok: true, status });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const enrollmentId = url.searchParams.get('enrollmentId');

    if (!enrollmentId) {
      return NextResponse.json(
        { error: 'ENROLLMENT_ID_REQUIRED', message: 'Identifiant d’inscription manquant.' },
        { status: 400 },
      );
    }

    await prisma.courseEnrollment.deleteMany({
      where: { id: enrollmentId, courseId: id, organizationId: auth.organizationId },
    });

    return NextResponse.json({ ok: true });
  });
}
