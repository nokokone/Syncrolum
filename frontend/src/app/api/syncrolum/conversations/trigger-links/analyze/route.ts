export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../../_helpers';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const daysParam = parseInt(url.searchParams.get('days') || '30', 10);
    const days = Math.min(Math.max(daysParam, 7), 90);

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    // Fetch all trigger links for this org
    const links = await prisma.triggerLink.findMany({
      where: { organizationId: auth.organizationId },
      select: {
        id: true,
        name: true,
        slug: true,
        destinationUrl: true,
        totalClicks: true,
        uniqueClicks: true,
        createdAt: true,
      },
    });

    const linkIds = links.map((l) => l.id);

    // Fetch clicks within the date range
    const clicks =
      linkIds.length > 0
        ? await prisma.triggerLinkClick.findMany({
            where: {
              triggerLinkId: { in: linkIds },
              clickedAt: { gte: startDate },
            },
            select: {
              id: true,
              triggerLinkId: true,
              clickedAt: true,
              contactId: true,
            },
            orderBy: { clickedAt: 'asc' },
          })
        : [];

    // Aggregate by date using a Map
    const clicksMap = new Map<
      string,
      { date: string; total: number; byLink: Record<string, number> }
    >();

    for (let i = 0; i <= days; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const dateKey = d.toISOString().split('T')[0] ?? '';
      clicksMap.set(dateKey, {
        date: dateKey,
        total: 0,
        byLink: {},
      });
    }

    const linkMap = new Map(links.map((l) => [l.id, l.name]));

    for (const click of clicks) {
      const dateKey = click.clickedAt.toISOString().split('T')[0] ?? '';
      let entry = clicksMap.get(dateKey);
      if (!entry) {
        entry = { date: dateKey, total: 0, byLink: {} };
        clicksMap.set(dateKey, entry);
      }
      entry.total++;
      const linkName = linkMap.get(click.triggerLinkId) || 'Lien inconnu';
      entry.byLink[linkName] = (entry.byLink[linkName] || 0) + 1;
    }

    const timeline = Array.from(clicksMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    // Summary per link
    const summary = links
      .map((l) => {
        const linkClicksInRange = clicks.filter((c) => c.triggerLinkId === l.id);
        return {
          id: l.id,
          name: l.name,
          slug: l.slug,
          destinationUrl: l.destinationUrl,
          totalClicksAllTime: l.totalClicks,
          uniqueClicksAllTime: l.uniqueClicks,
          clicksInRange: linkClicksInRange.length,
        };
      })
      .sort((a, b) => b.totalClicksAllTime - a.totalClicksAllTime);

    const totalClicksInRange = clicks.length;

    return NextResponse.json({
      days,
      totalClicksInRange,
      timeline,
      summary,
    });
  });
}
