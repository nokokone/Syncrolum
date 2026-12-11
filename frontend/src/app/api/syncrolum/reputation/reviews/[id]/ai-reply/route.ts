export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { generateReviewReplySuggestion } from '@/lib/server/reputation/service';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const review = await prisma.testimonial.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!review) {
      return jsonError('NOT_FOUND', 404);
    }

    const settings = await prisma.reputationSettings.findUnique({
      where: { organizationId: auth.organizationId },
    });

    const tone =
      (settings?.reviewsAiTone as 'PROFESSIONAL' | 'FRIENDLY' | 'CONCISE') || 'PROFESSIONAL';
    const reply = generateReviewReplySuggestion(
      {
        authorName: review.authorName,
        rating: review.rating,
        body: review.body,
      },
      tone,
    );

    return NextResponse.json({
      ok: true,
      suggestedReply: reply,
      tone,
    });
  });
}
