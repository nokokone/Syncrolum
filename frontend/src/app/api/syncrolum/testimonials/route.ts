// GET  /api/syncrolum/testimonials         — list all testimonials in org
// POST /api/syncrolum/testimonials         — owner creates one directly
//                                            (status defaults to APPROVED)
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';

const CreateBody = z.object({
  authorName: z.string().trim().min(1).max(120),
  authorRole: z.string().trim().max(120).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  body: z.string().trim().min(10).max(2000),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const items = await prisma.testimonial.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return NextResponse.json({ items });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const json = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const t = await prisma.testimonial.create({
      data: {
        organizationId: auth.organizationId,
        authorName: parsed.data.authorName,
        authorRole: parsed.data.authorRole ?? null,
        rating: parsed.data.rating ?? 5,
        body: parsed.data.body,
        source: 'owner',
        status: 'APPROVED',
      },
    });
    return NextResponse.json({ ok: true, testimonial: t }, { status: 201 });
  });
}
