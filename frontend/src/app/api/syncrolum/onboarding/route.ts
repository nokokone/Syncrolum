// POST /api/syncrolum/onboarding
//
// Creates the user's first Organization and corresponding OWNER
// membership in one transaction. Called from the post-signup onboarding
// screen. Idempotent: hitting it again returns the existing org.
//
// Trial: Organization.billingStatus starts as TRIALING with
// trialEndsAt = createdAt + 14 days. No card, no provider call.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { verifyCsrf } from '@/lib/server/auth';
import { requireAuth } from '@/lib/server/middleware';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';

const TRIAL_DAYS = 14;

const Body = z.object({
  name: z.string().trim().min(1).max(120),
  orgName: z.string().trim().min(1).max(120),
});

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

async function uniqueSlug(base: string): Promise<string> {
  const b = slugify(base) || 'org';
  for (let i = 0; i < 20; i++) {
    const candidate = i === 0 ? b : `${b}-${i + 1}`;
    const existing = await prisma.organization.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
  }
  return `${b}-${Date.now()}`;
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const csrfCheck = verifyCsrf(req);
    if (csrfCheck) return csrfCheck;

    const auth = await requireAuth();
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = Body.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'VALIDATION_FAILED' }, { status: 400 });
    }
    const { name, orgName } = parsed.data;

    const userId = auth.user.sub;

    // Idempotency: if user already owns an org, return it.
    const existing = await prisma.organization.findFirst({
      where: { ownerId: userId },
      orderBy: { createdAt: 'asc' },
    });
    if (existing) {
      return NextResponse.json(
        { ok: true, organizationId: existing.id, slug: existing.slug },
        { status: 200 },
      );
    }

    const slug = await uniqueSlug(orgName);
    const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000);

    const org = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.user.update({
        where: { id: userId },
        data: { name },
      });

      const o = await tx.organization.create({
        data: {
          slug,
          name: orgName,
          ownerId: userId,
          plan: 'STARTER',
          billingStatus: 'TRIALING',
          trialEndsAt,
        },
      });

      await tx.organizationMember.create({
        data: {
          organizationId: o.id,
          userId,
          role: 'OWNER',
        },
      });

      return o;
    });

    log.info('onboarding.org_created', {
      requestId: ctx.requestId,
      userId,
      organizationId: org.id,
      slug: org.slug,
    });

    return NextResponse.json(
      { ok: true, organizationId: org.id, slug: org.slug },
      { status: 201 },
    );
  });
}
