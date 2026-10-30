// POST /api/public/testimonials/[orgSlug] — public form, no auth.
// A visitor submits a testimonial via /t/<orgSlug>. We rate-limit per IP
// to blunt abuse, resolve the org by its slug, and insert PENDING.
// GET returns the org's APPROVED testimonials (used by the public site
// block when the publisher opts in).
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { redis } from '@/lib/server/redis';

const Body = z.object({
  authorName: z.string().trim().min(1).max(120),
  authorRole: z.string().trim().max(120).optional(),
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(10).max(2000),
});

// Lightweight per-IP throttle (5 submissions / hour). Redis-backed when
// available; no-op in local dev without Redis. Not a full rate limiter —
// just prevents trivial abuse until a shared primitive exists in the
// server/middleware tree.
const RATE_WINDOW_SEC = 60 * 60;
const RATE_MAX = 5;

function clientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
}

async function throttle(ip: string, orgSlug: string): Promise<boolean> {
  if (!redis) return false;
  const key = `public:testimonial:${orgSlug}:${ip}`;
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, RATE_WINDOW_SEC);
  return count > RATE_MAX;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ orgSlug: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const { orgSlug } = await params;
    const org = await prisma.organization.findUnique({
      where: { slug: orgSlug },
      select: { id: true, name: true },
    });
    if (!org) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    const items = await prisma.testimonial.findMany({
      where: { organizationId: org.id, status: 'APPROVED' },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: { id: true, authorName: true, authorRole: true, rating: true, body: true },
    });
    return NextResponse.json({ organization: { name: org.name }, items });
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ orgSlug: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const { orgSlug } = await params;
    const ip = clientIp(req);
    if (await throttle(ip, orgSlug)) {
      return NextResponse.json(
        { error: 'TOO_MANY_SUBMISSIONS' },
        { status: 429, headers: { 'Retry-After': String(RATE_WINDOW_SEC) } },
      );
    }
    const org = await prisma.organization.findUnique({
      where: { slug: orgSlug },
      select: { id: true },
    });
    if (!org) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

    const json = await req.json().catch(() => null);
    const parsed = Body.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'VALIDATION_FAILED' }, { status: 400 });
    }

    await prisma.testimonial.create({
      data: {
        organizationId: org.id,
        authorName: parsed.data.authorName,
        authorRole: parsed.data.authorRole ?? null,
        rating: parsed.data.rating,
        body: parsed.data.body,
        source: 'public',
        status: 'PENDING',
        ipAddress: ip,
      },
    });
    return NextResponse.json({ ok: true });
  });
}
