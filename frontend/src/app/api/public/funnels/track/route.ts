export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { redis } from '@/lib/server/redis';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';

const TrackEventSchema = z.object({
  funnelId: z.string().uuid(),
  stepId: z.string().uuid(),
  sessionId: z.string().trim().min(8).max(128),
  contactId: z.string().uuid().optional(),
  variant: z.enum(['A', 'B']).default('A'),
  eventType: z.enum([
    'VIEW',
    'OPTIN',
    'CHECKOUT_START',
    'PURCHASE',
    'BUMP_ACCEPT',
    'UPSELL_ACCEPT',
    'UPSELL_DECLINE',
  ]),
  revenueXof: z.number().int().min(0).default(0),
});

function clientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
}

const RATE_WINDOW_SEC = 60;
const RATE_MAX = 60; // Max 60 events per minute per IP

async function throttle(ip: string): Promise<boolean> {
  if (!redis) return false;
  try {
    const key = `rate:funnel:track:${ip}`;
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, RATE_WINDOW_SEC);
    return count > RATE_MAX;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const ip = clientIp(req);
    const isThrottled = await throttle(ip);
    if (isThrottled) {
      return NextResponse.json({ error: 'RATE_LIMITED' }, { status: 429 });
    }

    let bodyJson: unknown;
    try {
      bodyJson = await req.json();
    } catch {
      return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
    }

    const parsed = TrackEventSchema.safeParse(bodyJson);
    if (!parsed.success) {
      return NextResponse.json({ error: 'VALIDATION_FAILED' }, { status: 400 });
    }

    const { funnelId, stepId, sessionId, contactId, variant, eventType, revenueXof } = parsed.data;

    // Verify funnel and step exist
    const step = await prisma.funnelStep.findFirst({
      where: { id: stepId, funnelId },
      select: { id: true },
    });
    if (!step) {
      return NextResponse.json({ error: 'STEP_NOT_FOUND' }, { status: 404 });
    }

    const event = await prisma.funnelEvent.create({
      data: {
        funnelId,
        stepId,
        sessionId,
        contactId: contactId ?? null,
        variant,
        eventType,
        revenueXof,
      },
    });

    return NextResponse.json({ ok: true, eventId: event.id });
  });
}
