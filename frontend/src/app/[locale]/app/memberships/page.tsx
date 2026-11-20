import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { MembershipsClient, type CourseListItem } from '@/components/memberships/MembershipsClient';

export default async function MembershipsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  let rawCourses: Array<{
    id: string;
    slug: string;
    title: string;
    description: string | null;
    thumbnailUrl: string | null;
    accessType: string;
    priceXof: number;
    requiredTag: string | null;
    isPublished: boolean;
    createdAt: Date;
    updatedAt: Date;
    modules: Array<{ id: string; _count: { lessons: number } }>;
    _count: { enrollments: number };
  }> = [];

  try {
    rawCourses = await prisma.course.findMany({
      where: { organizationId: org.id },
      include: {
        modules: {
          select: {
            id: true,
            _count: { select: { lessons: true } },
          },
        },
        _count: {
          select: { enrollments: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  } catch (err) {
    console.error('[SSR memberships] Échec du chargement des formations en base:', err);
  }

  const serializedCourses: CourseListItem[] = rawCourses.map((c) => {
    const totalLessons = c.modules.reduce((acc, m) => acc + m._count.lessons, 0);
    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      description: c.description,
      thumbnailUrl: c.thumbnailUrl,
      accessType: c.accessType as 'FREE' | 'PAID' | 'TAG_GATED',
      priceXof: c.priceXof,
      requiredTag: c.requiredTag,
      isPublished: c.isPublished,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
      moduleCount: c.modules.length,
      lessonCount: totalLessons,
      enrollmentCount: c._count.enrollments,
    };
  });

  return <MembershipsClient initialCourses={serializedCourses} orgSlug={org.slug} />;
}
