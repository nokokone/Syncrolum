import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentOrg, getCurrentUser } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { MlmStructuralTabs } from '@/components/network-marketing/MlmStructuralTabs';
import { DuplicationClient } from './DuplicationClient';

/**
 * V23 — Page Duplication MLM, reconstruite après la découverte que
 * l'ancien wrapper redirigeait vers /network-marketing?tab=duplication,
 * un query param plus géré nulle part (orphelin depuis V14 qui a
 * supprimé l'ancien NetworkMarketingClient).
 *
 * Fait désormais le fetch SSR des snapshots du Leader + le compte des
 * assets clonables (funnels / ai agents / courses), puis monte le
 * DuplicationClient. La barre 5-onglets structurelle est posée en
 * tête, cohérente avec les 4 autres pages du module.
 */
export default async function DuplicationPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  const [initialSnapshots, funnelsCount, agentsCount, coursesCount] = await Promise.all([
    prisma.leaderSnapshot.findMany({
      where: { organizationId: org.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        description: true,
        shareCode: true,
        isActive: true,
        includeFunnels: true,
        includeAgents: true,
        includeCourses: true,
        cloneCount: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.funnel.count({ where: { organizationId: org.id } }),
    prisma.aiAgent.count({ where: { organizationId: org.id } }),
    prisma.course.count({ where: { organizationId: org.id } }),
  ]);

  // Convert Date → ISO string to match the client prop interface
  // (LeaderSnapshotItem expects createdAt/updatedAt as string).
  const snapshots = initialSnapshots.map((s) => ({
    ...s,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="mx-auto w-full max-w-[1600px] space-y-6 px-6 py-8 lg:px-10">
        <MlmStructuralTabs locale={locale} />
        <DuplicationClient
          initialSnapshots={snapshots}
          orgSlug={org.slug}
          orgName={org.name}
          availableAssets={{ funnelsCount, agentsCount, coursesCount }}
        />
      </div>
    </div>
  );
}
