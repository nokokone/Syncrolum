export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError, pickDefined } from '../../_helpers';

const PatchBody = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  targetAt: z.string().datetime().nullable().optional(),
  evergreenMinutes: z
    .number()
    .int()
    .min(1)
    .max(60 * 24 * 365)
    .nullable()
    .optional(),
  onExpire: z.enum(['HIDE', 'SHOW_MESSAGE', 'REDIRECT']).optional(),
  expireMessage: z.string().max(400).nullable().optional(),
  redirectUrl: z.string().url().max(2000).nullable().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const row = await prisma.countdownTimer.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    const d = parsed.data;
    const data = pickDefined({
      name: d.name,
      targetAt: d.targetAt !== undefined ? (d.targetAt ? new Date(d.targetAt) : null) : undefined,
      evergreenMinutes: d.evergreenMinutes,
      onExpire: d.onExpire,
      expireMessage: d.expireMessage,
      redirectUrl: d.redirectUrl,
    });
    const updated = await prisma.countdownTimer.update({ where: { id }, data });
    return NextResponse.json({ ok: true, timer: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const row = await prisma.countdownTimer.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    await prisma.countdownTimer.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
