// GET  /api/syncrolum/countdowns - list for current org
// POST /api/syncrolum/countdowns - create (FIXED or EVERGREEN kind)
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';

const CreateBody = z.object({
  name: z.string().trim().min(1).max(120),
  kind: z.enum(['FIXED', 'EVERGREEN']).optional(),
  targetAt: z.string().datetime().optional().nullable(),
  evergreenMinutes: z
    .number()
    .int()
    .min(1)
    .max(60 * 24 * 365)
    .optional()
    .nullable(),
  onExpire: z.enum(['HIDE', 'SHOW_MESSAGE', 'REDIRECT']).optional(),
  expireMessage: z.string().max(400).optional().nullable(),
  redirectUrl: z.string().url().max(2000).optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const items = await prisma.countdownTimer.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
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
    const d = parsed.data;
    const kind = d.kind ?? 'FIXED';
    if (kind === 'FIXED' && !d.targetAt) {
      return jsonError('TARGET_REQUIRED_FOR_FIXED', 400);
    }
    if (kind === 'EVERGREEN' && !d.evergreenMinutes) {
      return jsonError('MINUTES_REQUIRED_FOR_EVERGREEN', 400);
    }
    const timer = await prisma.countdownTimer.create({
      data: {
        organizationId: auth.organizationId,
        name: d.name,
        kind,
        targetAt: d.targetAt ? new Date(d.targetAt) : null,
        evergreenMinutes: d.evergreenMinutes ?? null,
        onExpire: d.onExpire ?? 'HIDE',
        expireMessage: d.expireMessage ?? null,
        redirectUrl: d.redirectUrl ?? null,
      },
    });
    return NextResponse.json({ ok: true, timer }, { status: 201 });
  });
}
