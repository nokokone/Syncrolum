// GET  /api/syncrolum/deals            — list open deals
// POST /api/syncrolum/deals            — create a deal
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';
import { ensureDefaultPipeline } from '@/lib/crm/default-pipeline';

const CreateBody = z.object({
  title: z.string().trim().min(1).max(200),
  stageId: z.string().optional(),
  contactId: z.string().optional().nullable(),
  valueCents: z.number().int().min(0).optional().nullable(),
  currency: z.string().length(3).optional(),
  probability: z.number().int().min(0).max(100).optional(),
  expectedCloseAt: z.string().datetime().optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const items = await prisma.deal.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        contact: {
          select: { id: true, firstName: true, lastName: true, company: true, email: true },
        },
        stage: { select: { id: true, name: true, color: true, position: true } },
      },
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

    // Ensure a default pipeline + stages exist.
    const pipeline = await ensureDefaultPipeline(auth.organizationId);

    // Resolve the target stage. If none provided, use the first stage.
    let stageId = d.stageId;
    if (!stageId) {
      const first = await prisma.pipelineStage.findFirst({
        where: { pipelineId: pipeline.id },
        orderBy: { position: 'asc' },
        select: { id: true },
      });
      if (!first) return jsonError('NO_STAGE', 500);
      stageId = first.id;
    } else {
      // Validate stage belongs to this pipeline.
      const stage = await prisma.pipelineStage.findFirst({
        where: { id: stageId, pipelineId: pipeline.id },
        select: { id: true },
      });
      if (!stage) return jsonError('INVALID_STAGE', 400);
    }

    // Validate contact belongs to this org if provided.
    if (d.contactId) {
      const contact = await prisma.contact.findFirst({
        where: { id: d.contactId, organizationId: auth.organizationId },
        select: { id: true },
      });
      if (!contact) return jsonError('INVALID_CONTACT', 400);
    }

    const deal = await prisma.deal.create({
      data: {
        organizationId: auth.organizationId,
        pipelineId: pipeline.id,
        stageId,
        contactId: d.contactId ?? null,
        title: d.title,
        valueCents: d.valueCents ?? null,
        currency: d.currency ?? 'USD',
        probability: d.probability ?? 50,
        expectedCloseAt: d.expectedCloseAt ? new Date(d.expectedCloseAt) : null,
        assignedToUserId: auth.userId,
      },
      include: {
        contact: { select: { id: true, firstName: true, lastName: true, company: true } },
        stage: { select: { id: true, name: true, color: true } },
      },
    });
    return NextResponse.json({ ok: true, deal }, { status: 201 });
  });
}
