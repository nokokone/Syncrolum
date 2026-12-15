// GET    /api/syncrolum/opportunities/[id] — get opportunity details
// PATCH  /api/syncrolum/opportunities/[id] — update opportunity (fields, stage move, status transition)
// DELETE /api/syncrolum/opportunities/[id] — delete opportunity
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { findForeignRef, foreignRefMessage } from '@/lib/server/tenant/ownership';
import { fireAutomations } from '@/lib/syncrolum/automations';

const UpdateOpportunityBody = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  pipelineId: z.string().optional(),
  stageId: z.string().optional(),
  contactId: z.string().optional().nullable(),
  value: z.number().min(0).optional(),
  currency: z.string().length(3).optional(),
  status: z.enum(['OPEN', 'WON', 'LOST', 'ABANDONED']).optional(),
  lostReason: z.string().max(500).optional().nullable(),
  ownerId: z.string().optional().nullable(),
  followerIds: z.array(z.string()).optional(),
  businessName: z.string().max(200).optional().nullable(),
  source: z.string().max(100).optional().nullable(),
  tags: z.array(z.string()).optional(),
  position: z.number().int().min(0).optional(),
  expectedCloseAt: z.string().datetime().optional().nullable(),
  closedAt: z.string().datetime().optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const opportunity = await prisma.opportunity.findFirst({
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
            tags: true,
          },
        },
        stage: {
          select: {
            id: true,
            name: true,
            color: true,
            position: true,
            isWon: true,
            isLost: true,
          },
        },
        pipeline: {
          select: {
            id: true,
            name: true,
          },
        },
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!opportunity) return jsonError('OPPORTUNITY_NOT_FOUND', 404, 'Opportunité introuvable');

    return NextResponse.json({ opportunity });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const existing = await prisma.opportunity.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!existing) return jsonError('OPPORTUNITY_NOT_FOUND', 404, 'Opportunité introuvable');

    const json = await req.json().catch(() => null);
    const parsed = UpdateOpportunityBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400, parsed.error.message);

    const d = parsed.data;

    // Isolation : tout identifiant envoyé par le client doit appartenir à
    // l'organisation courante (sinon on rattachait, et renvoyait, la donnée
    // d'un autre locataire).
    const targetPipelineId = d.pipelineId ?? existing.pipelineId;
    const foreign = await findForeignRef(auth.organizationId, {
      contactId: d.contactId,
      pipelineId: d.pipelineId,
      userId: d.ownerId,
    });
    if (foreign) return jsonError('INVALID_REFERENCE', 400, foreignRefMessage(foreign));
    if (d.stageId !== undefined || d.pipelineId !== undefined) {
      const stageToCheck = d.stageId ?? existing.stageId;
      const stageForeign = await findForeignRef(auth.organizationId, {
        pipelineId: targetPipelineId,
        stageId: stageToCheck,
      });
      if (stageForeign) {
        return jsonError('INVALID_REFERENCE', 400, foreignRefMessage(stageForeign));
      }
    }

    const updateData: Prisma.OpportunityUpdateInput = {};

    if (d.name !== undefined) updateData.name = d.name;
    if (d.value !== undefined) updateData.value = d.value;
    if (d.currency !== undefined) updateData.currency = d.currency;
    if (d.status !== undefined) {
      updateData.status = d.status;
      if (d.status === 'WON' && !existing.closedAt) {
        updateData.closedAt = new Date();
      } else if (d.status === 'OPEN') {
        updateData.closedAt = null;
      }
    }
    if (d.lostReason !== undefined) updateData.lostReason = d.lostReason;
    if (d.ownerId !== undefined)
      updateData.owner = d.ownerId ? { connect: { id: d.ownerId } } : { disconnect: true };
    if (d.followerIds !== undefined) updateData.followerIds = d.followerIds;
    if (d.businessName !== undefined) updateData.businessName = d.businessName;
    if (d.source !== undefined) updateData.source = d.source;
    if (d.tags !== undefined) updateData.tags = d.tags;
    if (d.position !== undefined) updateData.position = d.position;
    if (d.notes !== undefined) updateData.notes = d.notes;

    if (d.expectedCloseAt !== undefined) {
      updateData.expectedCloseAt = d.expectedCloseAt ? new Date(d.expectedCloseAt) : null;
    }
    if (d.closedAt !== undefined) {
      updateData.closedAt = d.closedAt ? new Date(d.closedAt) : null;
    }

    if (d.contactId !== undefined) {
      updateData.contact = d.contactId ? { connect: { id: d.contactId } } : { disconnect: true };
    }

    if (d.pipelineId !== undefined && d.pipelineId !== existing.pipelineId) {
      updateData.pipeline = { connect: { id: d.pipelineId } };
    }

    const stageChanged = d.stageId && d.stageId !== existing.stageId;
    if (d.stageId !== undefined) {
      updateData.stage = { connect: { id: d.stageId } };
    }

    const updated = await prisma.opportunity.update({
      where: { id },
      data: updateData,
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
        stage: { select: { id: true, name: true, color: true } },
        pipeline: { select: { id: true, name: true } },
        owner: { select: { id: true, name: true, email: true } },
      },
    });

    // Fire automations
    if (d.status === 'WON' && existing.status !== 'WON') {
      await fireAutomations(auth.organizationId, 'DEAL_WON', {
        contactId: updated.contactId ?? undefined,
        dealId: updated.id,
        stageId: updated.stageId,
      }).catch(() => null);
    }

    if (stageChanged) {
      await fireAutomations(auth.organizationId, 'DEAL_STAGE_CHANGED', {
        contactId: updated.contactId ?? undefined,
        dealId: updated.id,
        stageId: updated.stageId,
      }).catch(() => null);
    }

    return NextResponse.json({ ok: true, opportunity: updated });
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

    const existing = await prisma.opportunity.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!existing) return jsonError('OPPORTUNITY_NOT_FOUND', 404, 'Opportunité introuvable');

    await prisma.opportunity.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true });
  });
}
