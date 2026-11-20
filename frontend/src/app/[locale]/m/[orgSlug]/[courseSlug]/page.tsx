import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/server/prisma';
import { getLearnerSession } from '@/lib/server/memberships/learner-auth';
import { LearnerPortal, type PortalCourse } from '@/components/memberships/LearnerPortal';
import { Lock, AlertCircle } from 'lucide-react';

interface LearnerPageProps {
  params: Promise<{
    locale: string;
    orgSlug: string;
    courseSlug: string;
  }>;
  searchParams: Promise<{
    token?: string;
  }>;
}

export default async function LearnerPage({ params, searchParams }: LearnerPageProps) {
  const { locale, orgSlug, courseSlug } = await params;
  const { token } = await searchParams;
  setRequestLocale(locale);

  // 1. Recherche de l'organisation et du cours
  const org = await prisma.organization.findUnique({
    where: { slug: orgSlug },
    select: { id: true, name: true, slug: true },
  });

  if (!org) {
    notFound();
  }

  const course = await prisma.course.findFirst({
    where: {
      organizationId: org.id,
      slug: courseSlug,
    },
    include: {
      modules: {
        orderBy: { position: 'asc' },
        include: {
          lessons: {
            orderBy: { position: 'asc' },
          },
        },
      },
    },
  });

  if (!course) {
    notFound();
  }

  // 2. Résolution de l'inscription de l'élève
  let enrollment: {
    id: string;
    contactId: string;
    accessToken: string;
    status: string;
    contact: {
      firstName: string | null;
      lastName: string | null;
    };
  } | null = null;

  // A. Si token fourni dans l'URL (Lien magique WhatsApp)
  if (token) {
    enrollment = await prisma.courseEnrollment.findFirst({
      where: {
        courseId: course.id,
        accessToken: token,
      },
      select: {
        id: true,
        contactId: true,
        accessToken: true,
        status: true,
        contact: {
          select: { firstName: true, lastName: true },
        },
      },
    });
  }

  // B. Fallback : Cookie de session élève
  if (!enrollment) {
    const session = await getLearnerSession();
    if (session && session.courseId === course.id) {
      enrollment = await prisma.courseEnrollment.findFirst({
        where: {
          id: session.enrollmentId,
          courseId: course.id,
        },
        select: {
          id: true,
          contactId: true,
          accessToken: true,
          status: true,
          contact: {
            select: { firstName: true, lastName: true },
          },
        },
      });
    }
  }

  // Si l'accès est révoqué
  if (enrollment && enrollment.status === 'REVOKED') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950 p-6 text-white">
        <div className="card max-w-md border-danger/40 bg-ink-900 p-8 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-danger/10 text-danger">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold">Accès Suspendu</h2>
          <p className="text-sm text-ink-300">
            Votre accès à la formation « {course.title} » a été suspendu par votre formateur.
            Veuillez le contacter directement sur WhatsApp.
          </p>
        </div>
      </div>
    );
  }

  // Si aucun token valide et aucune session active (Portail sécurisé)
  if (!enrollment) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950 p-6 text-white">
        <div className="card max-w-md border-ink-800 bg-ink-900 p-8 text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-500/10 text-brand-400">
            <Lock className="h-8 w-8" />
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-400">
              {org.name}
            </span>
            <h2 className="text-xl font-bold text-white mt-1">{course.title}</h2>
          </div>

          <p className="text-sm text-ink-300 leading-relaxed">
            Cette formation est réservée aux filleuls et membres enregistrés. Veuillez utiliser
            votre <strong>lien d'accès magique WhatsApp</strong> envoyé par votre leader pour vous
            connecter instantanément.
          </p>

          <div className="rounded-lg border border-ink-800 bg-ink-950 p-4 text-xs text-ink-400">
            💡{' '}
            <em>
              Zéro mot de passe à retenir : cliquez simplement sur le lien reçu dans votre
              messagerie.
            </em>
          </div>
        </div>
      </div>
    );
  }

  // 3. Récupération de la progression existante de l'élève
  const allLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));

  const progressRecords = await prisma.lessonProgress.findMany({
    where: {
      contactId: enrollment.contactId,
      lessonId: { in: allLessonIds },
      completed: true,
    },
    select: { lessonId: true },
  });

  const completedLessonIds = progressRecords.map((p) => p.lessonId);

  const contactDisplayName =
    [enrollment.contact.firstName, enrollment.contact.lastName].filter(Boolean).join(' ') ||
    'Filleul';

  const portalCourse: PortalCourse = {
    id: course.id,
    slug: course.slug,
    title: course.title,
    description: course.description,
    thumbnailUrl: course.thumbnailUrl,
    orgName: org.name,
    orgSlug: org.slug,
    modules: course.modules.map((m) => ({
      id: m.id,
      title: m.title,
      position: m.position,
      lessons: m.lessons.map((l) => ({
        id: l.id,
        moduleId: l.moduleId,
        title: l.title,
        position: l.position,
        videoProvider: l.videoProvider,
        videoUrl: l.videoUrl,
        durationSec: l.durationSec,
        contentMd: l.contentMd,
        attachmentUrl: l.attachmentUrl,
        isFreePreview: l.isFreePreview,
      })),
    })),
  };

  return (
    <LearnerPortal
      course={portalCourse}
      contactName={contactDisplayName}
      accessToken={enrollment.accessToken}
      initialCompletedLessonIds={completedLessonIds}
    />
  );
}
