export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id: funnelId } = await params;

    const funnel = await prisma.funnel.findFirst({
      where: { id: funnelId, organizationId: auth.organizationId },
      include: {
        steps: {
          orderBy: { position: 'asc' },
          select: {
            id: true,
            name: true,
            slug: true,
            stepType: true,
            position: true,
            abTestEnabled: true,
            abSplitPercent: true,
          },
        },
      },
    });

    if (!funnel) {
      return jsonError('FUNNEL_NOT_FOUND', 404, 'Tunnel introuvable.');
    }

    const url = new URL(req.url);
    const period = url.searchParams.get('period') || '30d';

    let dateFilter: Date | undefined;
    if (period === '7d') {
      dateFilter = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === '30d') {
      dateFilter = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    }

    const eventsWhere = {
      funnelId,
      ...(dateFilter ? { createdAt: { gte: dateFilter } } : {}),
    };

    // Aggregate by step and eventType
    const grouped = await prisma.funnelEvent.groupBy({
      by: ['stepId', 'eventType', 'variant'],
      where: eventsWhere,
      _count: { id: true },
      _sum: { revenueXof: true },
    });

    // Unique sessions for AOV and EPC
    const allEvents = await prisma.funnelEvent.findMany({
      where: eventsWhere,
      select: {
        sessionId: true,
        eventType: true,
        revenueXof: true,
      },
    });

    const totalViews = allEvents.filter((e) => e.eventType === 'VIEW').length;
    const totalPurchases = allEvents.filter((e) => e.eventType === 'PURCHASE').length;
    const totalRevenueXof = allEvents.reduce((acc, e) => acc + (e.revenueXof ?? 0), 0);
    const uniqueBuyers = new Set(
      allEvents.filter((e) => e.eventType === 'PURCHASE').map((e) => e.sessionId),
    ).size;

    const aovXof = uniqueBuyers > 0 ? Math.round(totalRevenueXof / uniqueBuyers) : 0;
    const epcXof = totalViews > 0 ? Math.round((totalRevenueXof / totalViews) * 10) / 10 : 0;
    const overallConversionRate =
      totalViews > 0 ? Math.round((totalPurchases / totalViews) * 1000) / 10 : 0;

    // Per-step metrics
    const stepsAnalytics = funnel.steps.map((step) => {
      const stepEvents = grouped.filter((g) => g.stepId === step.id);

      const views = stepEvents
        .filter((g) => g.eventType === 'VIEW')
        .reduce((sum, g) => sum + g._count.id, 0);

      const optins = stepEvents
        .filter((g) => g.eventType === 'OPTIN')
        .reduce((sum, g) => sum + g._count.id, 0);

      const checkoutStarts = stepEvents
        .filter((g) => g.eventType === 'CHECKOUT_START')
        .reduce((sum, g) => sum + g._count.id, 0);

      const purchases = stepEvents
        .filter((g) => g.eventType === 'PURCHASE')
        .reduce((sum, g) => sum + g._count.id, 0);

      const revenueXof = stepEvents
        .filter((g) => g.eventType === 'PURCHASE')
        .reduce((sum, g) => sum + (g._sum.revenueXof ?? 0), 0);

      // Conversion calculation depends on stepType
      let conversionRate = 0;
      if (step.stepType === 'OPTIN') {
        conversionRate = views > 0 ? (optins / views) * 100 : 0;
      } else if (step.stepType === 'CHECKOUT' || step.stepType === 'SALES') {
        conversionRate = views > 0 ? (purchases / views) * 100 : 0;
      } else {
        conversionRate = views > 0 ? ((optins + purchases) / views) * 100 : 0;
      }

      // A/B breakdown
      const variantA = {
        views: stepEvents
          .filter((g) => g.variant === 'A' && g.eventType === 'VIEW')
          .reduce((sum, g) => sum + g._count.id, 0),
        conversions: stepEvents
          .filter(
            (g) => g.variant === 'A' && (g.eventType === 'OPTIN' || g.eventType === 'PURCHASE'),
          )
          .reduce((sum, g) => sum + g._count.id, 0),
        revenueXof: stepEvents
          .filter((g) => g.variant === 'A' && g.eventType === 'PURCHASE')
          .reduce((sum, g) => sum + (g._sum.revenueXof ?? 0), 0),
      };

      const variantB = {
        views: stepEvents
          .filter((g) => g.variant === 'B' && g.eventType === 'VIEW')
          .reduce((sum, g) => sum + g._count.id, 0),
        conversions: stepEvents
          .filter(
            (g) => g.variant === 'B' && (g.eventType === 'OPTIN' || g.eventType === 'PURCHASE'),
          )
          .reduce((sum, g) => sum + g._count.id, 0),
        revenueXof: stepEvents
          .filter((g) => g.variant === 'B' && g.eventType === 'PURCHASE')
          .reduce((sum, g) => sum + (g._sum.revenueXof ?? 0), 0),
      };

      const variantAConversionRate =
        variantA.views > 0 ? Math.round((variantA.conversions / variantA.views) * 1000) / 10 : 0;
      const variantBConversionRate =
        variantB.views > 0 ? Math.round((variantB.conversions / variantB.views) * 1000) / 10 : 0;

      return {
        stepId: step.id,
        name: step.name,
        slug: step.slug,
        stepType: step.stepType,
        position: step.position,
        views,
        optins,
        checkoutStarts,
        purchases,
        revenueXof,
        conversionRate: Math.round(conversionRate * 10) / 10,
        abTest: step.abTestEnabled
          ? {
              enabled: true,
              splitPercent: step.abSplitPercent,
              variantA: {
                ...variantA,
                conversionRate: variantAConversionRate,
              },
              variantB: {
                ...variantB,
                conversionRate: variantBConversionRate,
              },
              leadingVariant:
                variantAConversionRate > variantBConversionRate
                  ? 'A'
                  : variantBConversionRate > variantAConversionRate
                    ? 'B'
                    : 'TIE',
            }
          : { enabled: false },
      };
    });

    const recentEvents = await prisma.funnelEvent.findMany({
      where: eventsWhere,
      orderBy: { createdAt: 'desc' },
      take: 25,
      include: {
        contact: {
          select: { id: true, firstName: true, lastName: true, email: true, phone: true },
        },
        step: { select: { id: true, name: true, stepType: true } },
      },
    });

    return NextResponse.json({
      period,
      summary: {
        totalViews,
        totalPurchases,
        totalRevenueXof,
        uniqueBuyers,
        aovXof,
        epcXof,
        overallConversionRate,
      },
      steps: stepsAnalytics,
      recentEvents: (recentEvents || []).map((ev) => {
        const contactName =
          [ev.contact?.firstName, ev.contact?.lastName].filter(Boolean).join(' ') ||
          'Visiteur Anonyme';
        return {
          id: ev.id,
          eventType: ev.eventType,
          variant: ev.variant,
          revenueXof: ev.revenueXof,
          createdAt: ev.createdAt.toISOString(),
          stepName: ev.step.name,
          stepType: ev.step.stepType,
          contactName,
          contactEmail: ev.contact?.email || null,
          contactPhone: ev.contact?.phone || null,
        };
      }),
    });
  });
}
