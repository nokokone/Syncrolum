// GET  /api/syncrolum/opportunities/pipelines — list pipelines with ordered stages and opportunity counts
// POST /api/syncrolum/opportunities/pipelines — create a new pipeline
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { ensureDefaultPipeline } from '@/lib/crm/default-pipeline';

const StageSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(100),
  color: z.string().default('#0d9488'),
  position: z.number().int().min(0).default(0),
  includeInFunnelChart: z.boolean().default(true),
  includeInStageDistribution: z.boolean().default(true),
  isWon: z.boolean().default(false),
  isLost: z.boolean().default(false),
});

const CreatePipelineBody = z.object({
  name: z.string().trim().min(1).max(120),
  isDefault: z.boolean().optional().default(false),
  stages: z.array(StageSchema).optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    // Ensure default pipeline exists
    await ensureDefaultPipeline(auth.organizationId);

    const pipelines = await prisma.pipeline.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
      include: {
        stages: {
          orderBy: { position: 'asc' },
          include: {
            _count: {
              select: {
                opportunities: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json({ pipelines });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = CreatePipelineBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400, parsed.error.message);

    const { name, isDefault, stages } = parsed.data;

    const defaultStages = [
      {
        name: 'Lead',
        color: '#64748b',
        position: 0,
        includeInFunnelChart: true,
        includeInStageDistribution: true,
      },
      {
        name: 'Contacté',
        color: '#06b6d4',
        position: 1,
        includeInFunnelChart: true,
        includeInStageDistribution: true,
      },
      {
        name: 'RDV Planifié',
        color: '#0d9488',
        position: 2,
        includeInFunnelChart: true,
        includeInStageDistribution: true,
      },
      {
        name: 'Proposition',
        color: '#3b82f6',
        position: 3,
        includeInFunnelChart: true,
        includeInStageDistribution: true,
      },
      {
        name: 'Gagné',
        color: '#10b981',
        position: 4,
        includeInFunnelChart: true,
        includeInStageDistribution: true,
        isWon: true,
      },
      {
        name: 'Perdu',
        color: '#ef4444',
        position: 5,
        includeInFunnelChart: true,
        includeInStageDistribution: true,
        isLost: true,
      },
    ];

    const stagesToCreate = stages && stages.length > 0 ? stages : defaultStages;

    const pipeline = await prisma.$transaction(async (tx) => {
      if (isDefault) {
        await tx.pipeline.updateMany({
          where: { organizationId: auth.organizationId, isDefault: true },
          data: { isDefault: false },
        });
      }

      const p = await tx.pipeline.create({
        data: {
          organizationId: auth.organizationId,
          name,
          isDefault,
        },
      });

      await tx.pipelineStage.createMany({
        data: stagesToCreate.map((s, idx) => ({
          pipelineId: p.id,
          name: s.name,
          color: s.color || '#0d9488',
          position: s.position ?? idx,
          includeInFunnelChart: s.includeInFunnelChart ?? true,
          includeInStageDistribution: s.includeInStageDistribution ?? true,
          isWon: s.isWon ?? false,
          isLost: s.isLost ?? false,
        })),
      });

      return tx.pipeline.findUnique({
        where: { id: p.id },
        include: {
          stages: { orderBy: { position: 'asc' } },
        },
      });
    });

    return NextResponse.json({ ok: true, pipeline }, { status: 201 });
  });
}
