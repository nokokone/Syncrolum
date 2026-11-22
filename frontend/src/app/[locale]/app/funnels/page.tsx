import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import {
  FunnelsClient,
  type FunnelListItem,
  type FunnelGlobalKpis,
} from '@/components/funnels/FunnelsClient';
import { FUNNEL_TEMPLATES } from '@/lib/syncrolum/funnels/funnel-templates';

export default async function FunnelsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  let serializedFunnels: FunnelListItem[] = [];
  let kpis: FunnelGlobalKpis = {
    totalFunnels: 0,
    totalViews: 0,
    totalPurchases: 0,
    totalRevenueXof: 0,
    avgConversionRate: 0,
  };

  try {
    const rawFunnels = await prisma.funnel.findMany({
      where: {
        organizationId: org.id,
        status: { not: 'ARCHIVED' },
      },
      include: {
        steps: {
          select: {
            id: true,
            name: true,
            slug: true,
            stepType: true,
            position: true,
          },
        },
        events: {
          select: {
            eventType: true,
            revenueXof: true,
          },
        },
        _count: {
          select: {
            steps: true,
            events: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    let sumViews = 0;
    let sumPurchases = 0;
    let sumRevenue = 0;

    serializedFunnels = rawFunnels.map((f) => {
      const events = Array.isArray(f.events) ? f.events : [];
      const views = events.filter((e) => e.eventType === 'VIEW').length;
      const purchases = events.filter((e) => e.eventType === 'PURCHASE').length;
      const revenue = events
        .filter((e) => e.eventType === 'PURCHASE')
        .reduce((sum, e) => sum + (e.revenueXof ?? 0), 0);
      const conversionRate = views > 0 ? (purchases / views) * 100 : 0;

      sumViews += views;
      sumPurchases += purchases;
      sumRevenue += revenue;

      return {
        id: f.id,
        name: f.name,
        slug: f.slug,
        type: f.type,
        status: f.status,
        stepsCount: f._count.steps,
        totalViews: views,
        totalPurchases: purchases,
        totalRevenueXof: revenue,
        conversionRate,
        createdAt: f.createdAt.toISOString(),
        updatedAt: f.updatedAt.toISOString(),
      };
    });

    kpis = {
      totalFunnels: serializedFunnels.length,
      totalViews: sumViews,
      totalPurchases: sumPurchases,
      totalRevenueXof: sumRevenue,
      avgConversionRate: sumViews > 0 ? (sumPurchases / sumViews) * 100 : 0,
    };
  } catch (err) {
    console.error('[SSR funnels] Échec du chargement des tunnels en base:', err);
  }

  return (
    <FunnelsClient
      initialFunnels={serializedFunnels}
      orgSlug={org.slug}
      orgName={org.name}
      kpis={kpis}
      templates={FUNNEL_TEMPLATES}
    />
  );
}
