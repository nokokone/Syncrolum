// GET    /api/syncrolum/deals/[id]  — full detail incl. contact + stage
// PATCH  /api/syncrolum/deals/[id]  — update (including move stage)
// DELETE /api/syncrolum/deals/[id]  — delete
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError, pickDefined } from '../../_helpers';
import { fireAutomations } from '@/lib/syncrolum/automations';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const deal = await prisma.deal.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            company: true,
          },
        },
        stage: { select: { id: true, name: true, color: true, isWon: true, isLost: true } },
        pipeline: {
          select: {
            id: true,
            name: true,
            stages: {
              orderBy: { position: 'asc' },
              select: { id: true, name: true, color: true, isWon: true, isLost: true },
            },
          },
        },
      },
    });
    if (!deal) return jsonError('NOT_FOUND', 404);
    return NextResponse.json({ deal });
  });
}

const PatchBody = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  stageId: z.string().optional(),
  contactId: z.string().nullable().optional(),
  valueCents: z.number().int().min(0).nullable().optional(),
  currency: z.string().length(3).optional(),
  probability: z.number().int().min(0).max(100).optional(),
  expectedCloseAt: z.string().datetime().nullable().optional(),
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
    const d = parsed.data;

    const row = await prisma.deal.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true, pipelineId: true, stageId: true, contactId: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    let targetStageIsWon = false;
    if (d.stageId) {
      const stage = await prisma.pipelineStage.findFirst({
        where: { id: d.stageId, pipelineId: row.pipelineId },
        select: { id: true, isWon: true, isLost: true },
      });
      if (!stage) return jsonError('INVALID_STAGE', 400);
      targetStageIsWon = stage.isWon;
    }
    if (d.contactId) {
      const contact = await prisma.contact.findFirst({
        where: { id: d.contactId, organizationId: auth.organizationId },
        select: { id: true },
      });
      if (!contact) return jsonError('INVALID_CONTACT', 400);
    }

    const data = pickDefined({
      title: d.title,
      stageId: d.stageId,
      contactId: d.contactId,
      valueCents: d.valueCents,
      currency: d.currency,
      probability: d.probability,
      expectedCloseAt:
        d.expectedCloseAt !== undefined
          ? d.expectedCloseAt
            ? new Date(d.expectedCloseAt)
            : null
          : undefined,
    });
    const updated = await prisma.deal.update({
      where: { id },
      data,
      include: {
        contact: { select: { id: true, firstName: true, lastName: true, company: true } },
        stage: { select: { id: true, name: true, color: true } },
      },
    });

    // Fire automations if the stage changed.
    if (d.stageId && d.stageId !== row.stageId) {
      fireAutomations(auth.organizationId, 'DEAL_STAGE_CHANGED', {
        dealId: id,
        stageId: d.stageId,
        stageName: updated.stage.name,
        contactId: row.contactId ?? undefined,
      });
      if (targetStageIsWon) {
        fireAutomations(auth.organizationId, 'DEAL_WON', {
          dealId: id,
          stageId: d.stageId,
          contactId: row.contactId ?? undefined,
        });
      }
    }

    return NextResponse.json({ ok: true, deal: updated });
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

    const row = await prisma.deal.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    await prisma.deal.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
