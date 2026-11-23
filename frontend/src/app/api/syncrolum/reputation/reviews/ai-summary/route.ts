export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import { generateSmartReviewSummary } from '@/lib/server/reputation/service';

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const reviews = await prisma.testimonial.findMany({
      where: { organizationId: auth.organizationId, status: 'APPROVED' },
      select: { authorName: true, rating: true, body: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const summary = generateSmartReviewSummary(reviews);

    return NextResponse.json({
      ok: true,
      summary,
      totalAnalyzed: reviews.length,
    });
  });
}
