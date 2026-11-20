import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { DuplicationClient, type LeaderSnapshotItem } from './DuplicationClient';

export default async function DuplicationPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  let initialSnapshots: LeaderSnapshotItem[] = [];
  let availableAssets = {
    funnelsCount: 0,
    agentsCount: 0,
    coursesCount: 0,
  };

  try {
    const [rawSnapshots, funnelsCount, agentsCount, coursesCount] = await Promise.all([
      prisma.leaderSnapshot.findMany({
        where: { organizationId: org.id },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.funnel.count({
        where: { organizationId: org.id, status: { not: 'ARCHIVED' } },
      }),
      prisma.aiAgent.count({
        where: { organizationId: org.id, isActive: true },
      }),
      prisma.course.count({
        where: { organizationId: org.id },
      }),
    ]);

    initialSnapshots = rawSnapshots.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      shareCode: s.shareCode,
      isActive: s.isActive,
      includeFunnels: s.includeFunnels,
      includeAgents: s.includeAgents,
      includeCourses: s.includeCourses,
      cloneCount: s.cloneCount,
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
    }));

    availableAssets = {
      funnelsCount,
      agentsCount,
      coursesCount,
    };
  } catch (err) {
    console.error('[DuplicationPage] Error loading snapshots:', err);
  }

  return (
    <DuplicationClient
      initialSnapshots={initialSnapshots}
      orgSlug={org.slug}
      orgName={org.name}
      availableAssets={availableAssets}
    />
  );
}
