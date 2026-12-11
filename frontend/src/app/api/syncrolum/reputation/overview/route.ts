export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';
import {
  getOrCreateReputationSettings,
  calculateOnboardingProgress,
} from '@/lib/server/reputation/service';

function getRangeDates(range: string): { start: Date; prevStart: Date } {
  const now = new Date();
  let days = 180; // 6m par défaut
  if (range === '30d') days = 30;
  else if (range === '90d') days = 90;
  else if (range === '1y') days = 365;

  const start = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const prevStart = new Date(start.getTime() - days * 24 * 60 * 60 * 1000);
  return { start, prevStart };
}

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const org = await prisma.organization.findUnique({
      where: { id: auth.organizationId },
      select: { id: true, name: true, slug: true },
    });

    const settings = await getOrCreateReputationSettings(auth.organizationId, org?.slug);

    const url = new URL(req.url);
    const range = url.searchParams.get('range') || '6m';
    const { start, prevStart } = getRangeDates(range);

    const [
      invitesSent,
      invitesPrev,
      reviewsRange,
      reviewsPrev,
      allReviews,
      requestsByChannel,
      competitors,
    ] = await Promise.all([
      prisma.reviewRequest.count({
        where: { organizationId: auth.organizationId, sentAt: { gte: start } },
      }),
      prisma.reviewRequest.count({
        where: { organizationId: auth.organizationId, sentAt: { gte: prevStart, lt: start } },
      }),
      prisma.testimonial.findMany({
        where: { organizationId: auth.organizationId, createdAt: { gte: start } },
        select: { id: true, rating: true, createdAt: true },
      }),
      prisma.testimonial.count({
        where: { organizationId: auth.organizationId, createdAt: { gte: prevStart, lt: start } },
      }),
      prisma.testimonial.findMany({
        where: { organizationId: auth.organizationId },
        select: { id: true, rating: true },
      }),
      prisma.reviewRequest.groupBy({
        by: ['channel'],
        where: { organizationId: auth.organizationId },
        _count: { id: true },
      }),
      prisma.reputationCompetitor.findMany({
        where: { organizationId: auth.organizationId },
        orderBy: { reviewCount: 'desc' },
      }),
    ]);

    // Calcul de la note moyenne
    const currentReviews = reviewsRange.length > 0 ? reviewsRange : allReviews;
    const avgRating =
      currentReviews.length > 0
        ? currentReviews.reduce((sum, r) => sum + r.rating, 0) / currentReviews.length
        : 5.0;

    // Calcul du sentiment
    const posCount = currentReviews.filter((r) => r.rating >= 4).length;
    const negCount = currentReviews.filter((r) => r.rating <= 2).length;
    const totalSentiment = currentReviews.length || 1;
    const sentimentPositive = Math.round((posCount / totalSentiment) * 100);
    const sentimentNegative = Math.round((negCount / totalSentiment) * 100);

    // Distribution des étoiles
    const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of currentReviews) {
      const star = r.rating;
      if (star in distribution) {
        distribution[star] = (distribution[star] ?? 0) + 1;
      }
    }

    // Canaux
    const channelsMap: Record<string, number> = { EMAIL: 0, SMS: 0, WHATSAPP: 0 };
    for (const c of requestsByChannel) {
      channelsMap[c.channel] = c._count.id;
    }

    // Évolutions vs période précédente
    const invitesDiff = invitesSent - invitesPrev;
    const reviewsDiff = reviewsRange.length - reviewsPrev;

    // Progression d'onboarding
    const onboarding = await calculateOnboardingProgress(auth.organizationId, settings);

    return NextResponse.json({
      range,
      stats: {
        invitesSent,
        invitesGoal: settings.invitesMonthlyGoal,
        invitesProgressPercent: Math.min(
          100,
          Math.round((invitesSent / (settings.invitesMonthlyGoal || 20)) * 100),
        ),
        invitesDiff,
        reviewsReceived: reviewsRange.length || allReviews.length,
        reviewsDiff,
        averageRating: Number(avgRating.toFixed(1)),
        sentimentPositive,
        sentimentNegative,
        distribution,
        channelsMap,
      },
      onboarding,
      settings: {
        invitesMonthlyGoal: settings.invitesMonthlyGoal,
        reviewLinkSlug: settings.reviewLinkSlug,
        externalReviewUrl: settings.externalReviewUrl,
        emailEnabled: settings.emailEnabled,
        smsEnabled: settings.smsEnabled,
        whatsappEnabled: settings.whatsappEnabled,
        gbpConnected: settings.gbpConnected,
        onboardingDismissed: settings.onboardingDismissed,
      },
      competitors,
      organizationName: org?.name || 'Mon Entreprise',
    });
  });
}
