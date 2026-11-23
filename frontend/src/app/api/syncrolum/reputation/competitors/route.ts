export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const CreateCompetitorSchema = z.object({
  name: z.string().trim().min(1).max(120),
  website: z.string().trim().url().optional().nullable().or(z.literal('')),
  rating: z.number().min(0).max(5).default(4.5),
  reviewCount: z.number().int().min(0).default(10),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const competitors = await prisma.reputationCompetitor.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { reviewCount: 'desc' },
    });

    return NextResponse.json({ competitors });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateCompetitorSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const competitor = await prisma.reputationCompetitor.create({
      data: {
        organizationId: auth.organizationId,
        name: parsed.data.name,
        website: parsed.data.website || null,
        rating: parsed.data.rating,
        reviewCount: parsed.data.reviewCount,
      },
    });

    return NextResponse.json({ ok: true, competitor }, { status: 201 });
  });
}
