export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { generateSmartReviewSummary } from '@/lib/server/reputation/service';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ widgetId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const { widgetId } = await params;

    const widget = await prisma.reviewWidget.findUnique({
      where: { id: widgetId },
      include: {
        organization: { select: { id: true, name: true, slug: true } },
      },
    });

    if (!widget) {
      return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    }

    const config = (widget.configJson as Record<string, unknown>) || {};
    const minRating = typeof config.minRating === 'number' ? config.minRating : 1;
    const maxItems = typeof config.maxItems === 'number' ? config.maxItems : 10;

    // Récupérer STRICTEMENT les avis approuvés (PUBLISHED)
    const reviews = await prisma.testimonial.findMany({
      where: {
        organizationId: widget.organizationId,
        status: 'APPROVED',
        rating: { gte: minRating },
      },
      orderBy: { createdAt: 'desc' },
      take: maxItems,
      select: {
        id: true,
        authorName: true,
        authorRole: true,
        rating: true,
        body: true,
        responseBody: true,
        respondedAt: true,
        createdAt: true,
      },
    });

    const allApprovedReviews = await prisma.testimonial.findMany({
      where: {
        organizationId: widget.organizationId,
        status: 'APPROVED',
      },
      select: { rating: true, authorName: true, body: true },
    });

    const totalCount = allApprovedReviews.length;
    const avgRating =
      totalCount > 0
        ? Number((allApprovedReviews.reduce((sum, r) => sum + r.rating, 0) / totalCount).toFixed(1))
        : 5.0;

    let aiSummary = null;
    if (config.aiSummaryEnabled) {
      aiSummary = generateSmartReviewSummary(allApprovedReviews);
    }

    return NextResponse.json(
      {
        widget: {
          id: widget.id,
          name: widget.name,
          templateKey: widget.templateKey,
          configJson: widget.configJson,
        },
        organization: {
          name: widget.organization.name,
          slug: widget.organization.slug,
        },
        stats: {
          averageRating: avgRating,
          totalReviews: totalCount,
        },
        aiSummary,
        reviews,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        },
      },
    );
  });
}
