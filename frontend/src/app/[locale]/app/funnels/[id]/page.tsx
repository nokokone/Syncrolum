import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import {
  FunnelBuilderClient,
  type FunnelDetailDto,
  type AvailableCourseDto,
} from '@/components/funnels/FunnelBuilderClient';

export default async function FunnelBuilderPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  let funnel: FunnelDetailDto | null = null;
  let availableCourses: AvailableCourseDto[] = [];

  try {
    const rawFunnel = await prisma.funnel.findFirst({
      where: {
        id,
        organizationId: org.id,
        status: { not: 'ARCHIVED' },
      },
      include: {
        steps: {
          orderBy: { position: 'asc' },
          include: {
            offers: {
              orderBy: { createdAt: 'asc' },
            },
          },
        },
      },
    });

    if (rawFunnel) {
      funnel = {
        id: rawFunnel.id,
        name: rawFunnel.name,
        slug: rawFunnel.slug,
        type: rawFunnel.type,
        status: rawFunnel.status,
        customDomain: rawFunnel.customDomain,
        organizationId: rawFunnel.organizationId,
        createdAt: rawFunnel.createdAt.toISOString(),
        updatedAt: rawFunnel.updatedAt.toISOString(),
        steps: rawFunnel.steps.map((st) => ({
          id: st.id,
          name: st.name,
          slug: st.slug,
          type: st.stepType,
          orderIndex: st.position,
          abTrafficSplit: st.abSplitPercent,
          abTestEnabled: st.abTestEnabled,
          contentJson: Array.isArray(st.contentJson)
            ? (st.contentJson as unknown as Record<string, unknown>[])
            : [],
          variantBJson: Array.isArray(st.variantBJson)
            ? (st.variantBJson as unknown as Record<string, unknown>[])
            : null,
          nextStepId: st.nextStepId,
          altStepId: st.altStepId,
          offers: st.offers.map((o) => ({
            id: o.id,
            name: o.title,
            headline: null,
            description: o.description,
            type: o.offerType,
            priceXof: o.priceXof,
            compareAtXof: null,
            courseId: o.courseId,
            applyTag: o.applyTag,
          })),
        })),
      };
    }

    const rawCourses = await prisma.course.findMany({
      where: { organizationId: org.id },
      select: { id: true, title: true, slug: true, priceXof: true },
      orderBy: { title: 'asc' },
    });

    availableCourses = rawCourses.map((c) => ({
      id: c.id,
      title: c.title,
      slug: c.slug,
      priceXof: c.priceXof,
    }));
  } catch (err) {
    console.error('[SSR funnel builder] Erreur de chargement:', err);
  }

  if (!funnel) {
    redirect(`/${locale}/app/funnels`);
  }

  return (
    <FunnelBuilderClient
      initialFunnel={funnel}
      orgSlug={org.slug}
      orgName={org.name}
      availableCourses={availableCourses}
    />
  );
}
