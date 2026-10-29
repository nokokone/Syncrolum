export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError, pickDefined } from '../../_helpers';

const PatchBody = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  subject: z.string().max(200).nullable().optional(),
  content: z.string().max(20000).nullable().optional(),
  status: z.enum(['DRAFT', 'SCHEDULED', 'PAUSED', 'CANCELLED']).optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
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
    const row = await prisma.campaign.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    const d = parsed.data;
    const data = pickDefined({
      name: d.name,
      subject: d.subject,
      content: d.content,
      status: d.status,
      scheduledAt:
        d.scheduledAt !== undefined ? (d.scheduledAt ? new Date(d.scheduledAt) : null) : undefined,
    });
    const updated = await prisma.campaign.update({
      where: { id },
      data,
    });
    return NextResponse.json({ ok: true, campaign: updated });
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
    const row = await prisma.campaign.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    await prisma.campaign.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
