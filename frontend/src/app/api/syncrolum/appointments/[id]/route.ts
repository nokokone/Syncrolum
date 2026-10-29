// PATCH + DELETE /api/syncrolum/appointments/[id]
export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError, pickDefined } from '../../_helpers';

const PatchBody = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(5000).nullable().optional(),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().optional(),
  status: z.enum(['SCHEDULED', 'CANCELLED', 'COMPLETED', 'NO_SHOW']).optional(),
  location: z.string().max(300).nullable().optional(),
  meetingUrl: z.string().url().nullable().optional(),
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
    const row = await prisma.appointment.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    const d = parsed.data;
    const data = pickDefined({
      title: d.title,
      description: d.description,
      startAt: d.startAt !== undefined ? new Date(d.startAt) : undefined,
      endAt: d.endAt !== undefined ? new Date(d.endAt) : undefined,
      status: d.status,
      location: d.location,
      meetingUrl: d.meetingUrl,
    });
    const updated = await prisma.appointment.update({
      where: { id },
      data,
    });
    return NextResponse.json({ ok: true, appointment: updated });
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
    const row = await prisma.appointment.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    await prisma.appointment.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
