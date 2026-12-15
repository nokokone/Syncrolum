// GET  /api/syncrolum/opportunities — list opportunities with filters, stages aggregation, metrics
// POST /api/syncrolum/opportunities — create an opportunity
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';
import { foreignRefMessage, isUserInOrganization } from '@/lib/server/tenant/ownership';
import { ensureDefaultPipeline } from '@/lib/crm/default-pipeline';
import { fireAutomations } from '@/lib/syncrolum/automations';

const CreateOpportunityBody = z.object({
  name: z.string().trim().min(1).max(200),
  pipelineId: z.string().optional(),
  stageId: z.string().optional(),
  contactId: z.string().optional().nullable(),
  value: z.number().min(0).default(0),
  currency: z.string().length(3).default('XOF'),
  status: z.enum(['OPEN', 'WON', 'LOST', 'ABANDONED']).default('OPEN'),
  lostReason: z.string().max(500).optional().nullable(),
  ownerId: z.string().optional().nullable(),
  followerIds: z.array(z.string()).optional(),
  businessName: z.string().max(200).optional().nullable(),
  source: z.string().max(100).optional().nullable(),
  tags: z.array(z.string()).optional(),
  position: z.number().int().min(0).optional(),
  expectedCloseAt: z.string().datetime().optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    await ensureDefaultPipeline(auth.organizationId);

    const url = new URL(req.url);
    const pipelineIdParam = url.searchParams.get('pipelineId');
    const statusParam = url.searchParams.get('status') || 'ALL';
    const stageIdParam = url.searchParams.get('stageId');
    const ownerIdParam = url.searchParams.get('ownerId');
    const tagParam = url.searchParams.get('tag');
    const searchParam = url.searchParams.get('search')?.trim();
    const sortParam = url.searchParams.get('sort') || 'position_asc';

    // 1. Resolve pipeline
    let pipeline = null;
    if (pipelineIdParam) {
      pipeline = await prisma.pipeline.findFirst({
        where: { id: pipelineIdParam, organizationId: auth.organizationId },
        include: { stages: { orderBy: { position: 'asc' } } },
      });
    }
    if (!pipeline) {
      pipeline = await prisma.pipeline.findFirst({
        where: { organizationId: auth.organizationId, isDefault: true },
        include: { stages: { orderBy: { position: 'asc' } } },
      });
    }
    if (!pipeline) {
      pipeline = await prisma.pipeline.findFirst({
        where: { organizationId: auth.organizationId },
        include: { stages: { orderBy: { position: 'asc' } } },
      });
    }
    if (!pipeline) {
      return jsonError('NO_PIPELINE', 404, 'Aucun pipeline trouvé');
    }

    // 2. Build where filter for opportunities
    const where: Prisma.OpportunityWhereInput = {
      organizationId: auth.organizationId,
      pipelineId: pipeline.id,
    };

    if (statusParam && statusParam !== 'ALL') {
      where.status = statusParam;
    }
    if (stageIdParam) {
      where.stageId = stageIdParam;
    }
    if (ownerIdParam) {
      where.ownerId = ownerIdParam;
    }
    if (tagParam) {
      where.tags = {
        array_contains: tagParam,
      };
    }
    if (searchParam) {
      where.OR = [
        { name: { contains: searchParam, mode: 'insensitive' } },
        { businessName: { contains: searchParam, mode: 'insensitive' } },
        { source: { contains: searchParam, mode: 'insensitive' } },
        { contact: { firstName: { contains: searchParam, mode: 'insensitive' } } },
        { contact: { lastName: { contains: searchParam, mode: 'insensitive' } } },
        { contact: { email: { contains: searchParam, mode: 'insensitive' } } },
        { contact: { company: { contains: searchParam, mode: 'insensitive' } } },
      ];
    }

    // 3. Determine order
    let orderBy: Prisma.OpportunityOrderByWithRelationInput[] = [
      { position: 'asc' },
      { createdAt: 'desc' },
    ];
    if (sortParam === 'value_desc') orderBy = [{ value: 'desc' }];
    else if (sortParam === 'value_asc') orderBy = [{ value: 'asc' }];
    else if (sortParam === 'date_desc') orderBy = [{ createdAt: 'desc' }];
    else if (sortParam === 'date_asc') orderBy = [{ createdAt: 'asc' }];
    else if (sortParam === 'name_asc') orderBy = [{ name: 'asc' }];

    // 4. Fetch opportunities
    const opportunities = await prisma.opportunity.findMany({
      where,
      orderBy,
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
            includeInFunnelChart: true,
            includeInStageDistribution: true,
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

    // 5. Compute stage aggregates
    const allPipelineOpps = await prisma.opportunity.findMany({
      where: {
        organizationId: auth.organizationId,
        pipelineId: pipeline.id,
        ...(statusParam && statusParam !== 'ALL' ? { status: statusParam } : {}),
      },
      select: {
        stageId: true,
        value: true,
      },
    });

    const stageAggregates: Record<string, { count: number; totalValue: number }> = {};
    for (const stage of pipeline.stages) {
      stageAggregates[stage.id] = { count: 0, totalValue: 0 };
    }
    for (const opp of allPipelineOpps) {
      const agg = stageAggregates[opp.stageId];
      if (agg) {
        agg.count += 1;
        agg.totalValue += opp.value || 0;
      }
    }

    const stagesWithStats = pipeline.stages.map((stage) => ({
      ...stage,
      count: stageAggregates[stage.id]?.count ?? 0,
      totalValue: stageAggregates[stage.id]?.totalValue ?? 0,
    }));

    // 6. Compute global metrics for the pipeline
    const statusMetricsRows = await prisma.opportunity.findMany({
      where: {
        organizationId: auth.organizationId,
        pipelineId: pipeline.id,
      },
      select: {
        status: true,
        value: true,
      },
    });

    let totalCount = 0;
    let totalValue = 0;
    let openCount = 0;
    let openValue = 0;
    let wonCount = 0;
    let wonValue = 0;
    let lostCount = 0;
    let lostValue = 0;
    let abandonedCount = 0;
    let abandonedValue = 0;

    for (const opp of statusMetricsRows) {
      const val = opp.value || 0;
      totalCount += 1;
      totalValue += val;
      if (opp.status === 'WON') {
        wonCount += 1;
        wonValue += val;
      } else if (opp.status === 'LOST') {
        lostCount += 1;
        lostValue += val;
      } else if (opp.status === 'ABANDONED') {
        abandonedCount += 1;
        abandonedValue += val;
      } else {
        openCount += 1;
        openValue += val;
      }
    }

    const conversionRate = totalCount > 0 ? Math.round((wonCount / totalCount) * 100) : 0;

    return NextResponse.json({
      pipeline,
      stages: stagesWithStats,
      opportunities,
      metrics: {
        totalCount,
        totalValue,
        openCount,
        openValue,
        wonCount,
        wonValue,
        lostCount,
        lostValue,
        abandonedCount,
        abandonedValue,
        conversionRate,
      },
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = CreateOpportunityBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400, parsed.error.message);

    const d = parsed.data;

    // Resolve pipeline
    let pipelineId = d.pipelineId;
    if (!pipelineId) {
      const defaultPip = await ensureDefaultPipeline(auth.organizationId);
      pipelineId = defaultPip.id;
    } else {
      const pip = await prisma.pipeline.findFirst({
        where: { id: pipelineId, organizationId: auth.organizationId },
        select: { id: true },
      });
      if (!pip) return jsonError('INVALID_PIPELINE', 400, 'Pipeline introuvable');
    }

    // Resolve stage
    let stageId = d.stageId;
    if (!stageId) {
      const firstStage = await prisma.pipelineStage.findFirst({
        where: { pipelineId },
        orderBy: { position: 'asc' },
        select: { id: true },
      });
      if (!firstStage)
        return jsonError('NO_STAGE_IN_PIPELINE', 500, 'Aucune étape dans le pipeline');
      stageId = firstStage.id;
    } else {
      const stage = await prisma.pipelineStage.findFirst({
        where: { id: stageId, pipelineId },
        select: { id: true },
      });
      if (!stage) return jsonError('INVALID_STAGE', 400, 'Étape invalide pour ce pipeline');
    }

    // Validate contact if provided
    if (d.contactId) {
      const contact = await prisma.contact.findFirst({
        where: { id: d.contactId, organizationId: auth.organizationId },
        select: { id: true },
      });
      if (!contact) return jsonError('INVALID_CONTACT', 400, 'Contact introuvable');
    }

    // Isolation : le responsable doit être membre de l'organisation.
    if (d.ownerId && !(await isUserInOrganization(auth.organizationId, d.ownerId))) {
      return jsonError('INVALID_OWNER', 400, foreignRefMessage('userId'));
    }

    // Position: append to end of stage
    let position = d.position;
    if (position === undefined) {
      const lastOpp = await prisma.opportunity.findFirst({
        where: { stageId },
        orderBy: { position: 'desc' },
        select: { position: true },
      });
      position = (lastOpp?.position ?? -1) + 1;
    }

    const opportunity = await prisma.opportunity.create({
      data: {
        organizationId: auth.organizationId,
        pipelineId,
        stageId,
        contactId: d.contactId ?? null,
        name: d.name,
        value: d.value,
        currency: d.currency,
        status: d.status,
        lostReason: d.lostReason ?? null,
        ownerId: d.ownerId ?? null,
        followerIds: d.followerIds ?? [],
        businessName: d.businessName ?? null,
        source: d.source ?? null,
        tags: d.tags ?? [],
        position,
        expectedCloseAt: d.expectedCloseAt ? new Date(d.expectedCloseAt) : null,
        notes: d.notes ?? null,
      },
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
      },
    });

    // Fire automations
    await fireAutomations(auth.organizationId, 'DEAL_STAGE_CHANGED', {
      contactId: d.contactId || undefined,
      dealId: opportunity.id,
      stageId,
    }).catch(() => null);

    return NextResponse.json({ ok: true, opportunity }, { status: 201 });
  });
}
