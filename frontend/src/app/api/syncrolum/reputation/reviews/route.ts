export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const CreateReviewSchema = z.object({
  authorName: z.string().trim().min(1).max(120),
  authorRole: z.string().trim().max(120).optional(),
  rating: z.number().int().min(1).max(5).default(5),
  body: z.string().trim().min(5).max(3000),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const status = url.searchParams.get('status') || 'ALL';
    const rating = url.searchParams.get('rating') || 'all';
    const source = url.searchParams.get('source') || 'all';
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');
    const q = url.searchParams.get('q')?.trim();

    const where: Record<string, unknown> = {
      organizationId: auth.organizationId,
    };

    if (status && status !== 'ALL') {
      where.status = status;
    }
    if (rating && rating !== 'all') {
      where.rating = parseInt(rating, 10);
    }
    if (source && source !== 'all') {
      where.source = source;
    }
    if (startDate || endDate) {
      where.createdAt = {
        ...(startDate ? { gte: new Date(startDate) } : {}),
        ...(endDate ? { lte: new Date(endDate) } : {}),
      };
    }
    if (q) {
      where.OR = [
        { authorName: { contains: q, mode: 'insensitive' } },
        { body: { contains: q, mode: 'insensitive' } },
        { authorRole: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [items, allStats] = await Promise.all([
      prisma.testimonial.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.testimonial.findMany({
        where: { organizationId: auth.organizationId },
        select: { status: true, rating: true },
      }),
    ]);

    const total = allStats.length;
    const pending = allStats.filter((s) => s.status === 'PENDING').length;
    const approved = allStats.filter((s) => s.status === 'APPROVED').length;
    const hidden = allStats.filter((s) => s.status === 'HIDDEN').length;
    const averageRating =
      total > 0
        ? Number((allStats.reduce((sum, s) => sum + s.rating, 0) / total).toFixed(1))
        : 5.0;

    return NextResponse.json({
      items,
      stats: {
        total,
        pending,
        approved,
        hidden,
        averageRating,
      },
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateReviewSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const testimonial = await prisma.testimonial.create({
      data: {
        organizationId: auth.organizationId,
        authorName: parsed.data.authorName,
        authorRole: parsed.data.authorRole || null,
        rating: parsed.data.rating,
        body: parsed.data.body,
        source: 'owner',
        status: 'APPROVED',
      },
    });

    return NextResponse.json({ ok: true, testimonial }, { status: 201 });
  });
}
