export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { redis } from '@/lib/server/redis';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { fireAutomations } from '@/lib/syncrolum/automations';

const OptinSchema = z.object({
  funnelId: z.string().uuid(),
  stepId: z.string().uuid(),
  sessionId: z.string().trim().min(8).max(128),
  variant: z.enum(['A', 'B']).default('A'),
  name: z.string().trim().max(120).optional(),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().max(30).optional(),
  applyTag: z.string().trim().max(80).optional(),
});

function clientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
}

const RATE_WINDOW_SEC = 60 * 60;
const RATE_MAX = 20; // 20 opt-ins per hour per IP

async function throttle(ip: string): Promise<boolean> {
  if (!redis) return false;
  try {
    const key = `rate:funnel:optin:${ip}`;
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

    const parsed = OptinSchema.safeParse(bodyJson);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const { funnelId, stepId, sessionId, variant, name, email, phone, applyTag } = parsed.data;

    // Verify funnel and step
    const step = await prisma.funnelStep.findFirst({
      where: { id: stepId, funnelId },
      include: {
        funnel: {
          select: {
            id: true,
            organizationId: true,
            slug: true,
            organization: { select: { slug: true } },
          },
        },
      },
    });

    if (!step) {
      return NextResponse.json({ error: 'STEP_NOT_FOUND' }, { status: 404 });
    }

    const orgId = step.funnel.organizationId;
    const orgSlug = step.funnel.organization.slug;
    const funnelSlug = step.funnel.slug;

    // 1. Upsert Contact in Organization
    const nameParts = (name ?? '').trim().split(/\s+/, 2);
    const firstName = nameParts[0] || null;
    const lastName = nameParts.length > 1 ? nameParts[1] : null;

    let contact = await prisma.contact.findFirst({
      where: { organizationId: orgId, email },
    });

    const tagsToApply = applyTag ? [applyTag.trim()] : [];

    if (contact) {
      const mergedTags = Array.from(new Set([...contact.tags, ...tagsToApply]));
      contact = await prisma.contact.update({
        where: { id: contact.id },
        data: {
          ...(firstName && !contact.firstName ? { firstName } : {}),
          ...(lastName && !contact.lastName ? { lastName } : {}),
          ...(phone && !contact.phone ? { phone } : {}),
          tags: mergedTags,
        },
      });
    } else {
      contact = await prisma.contact.create({
        data: {
          organizationId: orgId,
          email,
          ...(firstName ? { firstName } : {}),
          ...(lastName ? { lastName } : {}),
          ...(phone ? { phone } : {}),
          stage: 'LEAD',
          source: `funnel:${funnelSlug}`,
          tags: tagsToApply,
        },
      });
    }

    // 2. Record OPTIN event
    await prisma.funnelEvent.create({
      data: {
        funnelId,
        stepId,
        sessionId,
        contactId: contact.id,
        variant,
        eventType: 'OPTIN',
        revenueXof: 0,
      },
    });

    // 3. Trigger DAG Workflows
    try {
      fireAutomations(orgId, 'FORM_SUBMITTED', {
        contactId: contact.id,
      });
    } catch {
      // Best-effort automation trigger
    }

    // 4. Resolve next step
    let nextStepSlug = 'merci';
    let nextStepUrl = `/f/${orgSlug}/${funnelSlug}/merci`;

    if (step.nextStepId) {
      const nextStep = await prisma.funnelStep.findUnique({
        where: { id: step.nextStepId },
        select: { slug: true },
      });
      if (nextStep) {
        nextStepSlug = nextStep.slug;
        nextStepUrl = `/f/${orgSlug}/${funnelSlug}/${nextStep.slug}`;
      }
    } else {
      // Find step with position = current position + 1
      const nextByPos = await prisma.funnelStep.findFirst({
        where: { funnelId, position: { gt: step.position } },
        orderBy: { position: 'asc' },
        select: { slug: true },
      });
      if (nextByPos) {
        nextStepSlug = nextByPos.slug;
        nextStepUrl = `/f/${orgSlug}/${funnelSlug}/${nextByPos.slug}`;
      }
    }

    return NextResponse.json({
      ok: true,
      contactId: contact.id,
      nextStepSlug,
      nextStepUrl,
    });
  });
}
