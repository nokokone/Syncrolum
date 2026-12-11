import { prisma } from '@/lib/server/prisma';

export type AnalyticsPeriod = '7d' | '30d' | '90d' | 'all';

export interface TimelineDataPoint {
  date: string; // YYYY-MM-DD
  views: number;
  uniqueVisitors: number;
  conversions: number;
}

export interface PageStat {
  path: string;
  views: number;
  percentage: number;
}

export interface ReferrerStat {
  source: string;
  count: number;
  percentage: number;
}

export interface RecentEventSummary {
  id: string;
  eventType: string;
  path: string;
  visitorHash: string;
  createdAt: string;
  metadata?: Record<string, unknown> | undefined;
}

export interface AnalyticsReport {
  period: AnalyticsPeriod;
  totalViews: number;
  uniqueVisitors: number;
  formSubmissions: number;
  ctaClicks: number;
  conversionRate: number; // en % (ex: 3.5)
  timeline: TimelineDataPoint[];
  topPages: PageStat[];
  topReferrers: ReferrerStat[];
  recentEvents: RecentEventSummary[];
  hasData: boolean;
}

function formatDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export async function getProjectAnalytics(params: {
  projectId: string;
  organizationId: string;
  period?: AnalyticsPeriod;
}): Promise<AnalyticsReport> {
  const { projectId, organizationId, period = '30d' } = params;

  // 1. Déterminer la date de début
  const now = new Date();
  let startDate: Date | null = null;
  let daysCount = 30;

  if (period === '7d') {
    daysCount = 7;
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (period === '30d') {
    daysCount = 30;
    startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  } else if (period === '90d') {
    daysCount = 90;
    startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  } else {
    // 'all' : 1 an max par défaut pour la timeline
    daysCount = 365;
    startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
  }

  // 2. Requête en base strictement sur les événements enregistrés
  const events = await prisma.aIStudioAnalyticsEvent.findMany({
    where: {
      projectId,
      organizationId,
      ...(startDate ? { createdAt: { gte: startDate } } : {}),
    },
    orderBy: { createdAt: 'desc' },
  });

  if (events.length === 0) {
    // Construction d'une timeline vide avec des 0 pour chaque jour
    const emptyTimeline: TimelineDataPoint[] = [];
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      emptyTimeline.push({
        date: formatDateKey(d),
        views: 0,
        uniqueVisitors: 0,
        conversions: 0,
      });
    }

    return {
      period,
      totalViews: 0,
      uniqueVisitors: 0,
      formSubmissions: 0,
      ctaClicks: 0,
      conversionRate: 0,
      timeline: emptyTimeline,
      topPages: [],
      topReferrers: [],
      recentEvents: [],
      hasData: false,
    };
  }

  // 3. Agrégation des statistiques réelles
  let totalViews = 0;
  let formSubmissions = 0;
  let ctaClicks = 0;
  const uniqueVisitorHashes = new Set<string>();

  // Agrégations par jour
  const dayBuckets: Record<string, { views: number; visitors: Set<string>; conversions: number }> =
    {};

  // Initialiser tous les jours de la période
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    dayBuckets[formatDateKey(d)] = { views: 0, visitors: new Set(), conversions: 0 };
  }

  // Agrégations par page
  const pageMap: Record<string, number> = {};
  // Agrégations par source de trafic
  const referrerMap: Record<string, number> = {};

  for (const ev of events) {
    const dayKey = formatDateKey(ev.createdAt);
    if (!dayBuckets[dayKey]) {
      dayBuckets[dayKey] = { views: 0, visitors: new Set(), conversions: 0 };
    }

    if (ev.eventType === 'PAGE_VIEW') {
      totalViews++;
      uniqueVisitorHashes.add(ev.visitorHash);
      dayBuckets[dayKey].views++;
      dayBuckets[dayKey].visitors.add(ev.visitorHash);

      const path = ev.path || '/';
      pageMap[path] = (pageMap[path] || 0) + 1;

      // Source / Référent
      let source = 'Accès direct';
      if (ev.utmSource) {
        source = `Campagne: ${ev.utmSource}`;
      } else if (ev.referrer) {
        try {
          const parsed = new URL(ev.referrer);
          source = parsed.hostname.replace(/^www\./, '');
        } catch {
          source = ev.referrer.slice(0, 40);
        }
      }
      referrerMap[source] = (referrerMap[source] || 0) + 1;
    } else if (ev.eventType === 'FORM_SUBMIT') {
      formSubmissions++;
      dayBuckets[dayKey].conversions++;
    } else if (ev.eventType === 'CTA_CLICK') {
      ctaClicks++;
    }
  }

  const uniqueVisitors = uniqueVisitorHashes.size;
  const conversionRate =
    uniqueVisitors > 0 ? Math.round((formSubmissions / uniqueVisitors) * 1000) / 10 : 0;

  // Construction de la timeline ordonnée
  const timeline: TimelineDataPoint[] = Object.keys(dayBuckets)
    .sort()
    .map((date) => {
      const b = dayBuckets[date] || { views: 0, visitors: new Set<string>(), conversions: 0 };
      return {
        date,
        views: b.views,
        uniqueVisitors: b.visitors.size,
        conversions: b.conversions,
      };
    });

  // Top Pages
  const topPages: PageStat[] = Object.entries(pageMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([path, views]) => ({
      path,
      views,
      percentage: totalViews > 0 ? Math.round((views / totalViews) * 1000) / 10 : 0,
    }));

  // Top Referrers
  const topReferrers: ReferrerStat[] = Object.entries(referrerMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([source, count]) => ({
      source,
      count,
      percentage: totalViews > 0 ? Math.round((count / totalViews) * 1000) / 10 : 0,
    }));

  // Événements récents
  const recentEvents: RecentEventSummary[] = events.slice(0, 25).map((ev) => ({
    id: ev.id,
    eventType: ev.eventType,
    path: ev.path,
    visitorHash: ev.visitorHash.slice(0, 10) + '...',
    createdAt: ev.createdAt.toISOString(),
    metadata:
      typeof ev.metadataJson === 'object' && ev.metadataJson !== null
        ? (ev.metadataJson as Record<string, unknown>)
        : undefined,
  }));

  return {
    period,
    totalViews,
    uniqueVisitors,
    formSubmissions,
    ctaClicks,
    conversionRate,
    timeline,
    topPages,
    topReferrers,
    recentEvents,
    hasData: true,
  };
}
