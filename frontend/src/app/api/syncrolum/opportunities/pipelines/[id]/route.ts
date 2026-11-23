// GET    /api/syncrolum/opportunities/pipelines/[id] — get pipeline with stages
// PATCH  /api/syncrolum/opportunities/pipelines/[id] — update pipeline and reorder/edit stages
// DELETE /api/syncrolum/opportunities/pipelines/[id] — delete pipeline
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const StageUpdateSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(100),
  color: z.string().default('#0d9488'),
  position: z.number().int().min(0).default(0),
  includeInFunnelChart: z.boolean().default(true),
  includeInStageDistribution: z.boolean().default(true),
  isWon: z.boolean().default(false),
  isLost: z.boolean().default(false),
  _delete: z.boolean().optional(),
});

const UpdatePipelineBody = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  isDefault: z.boolean().optional(),
  stages: z.array(StageUpdateSchema).optional(),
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

    const pipeline = await prisma.pipeline.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        stages: {
          orderBy: { position: 'asc' },
          include: {
            _count: {
              select: { opportunities: true },
            },
          },
        },
      },
    });

    if (!pipeline) return jsonError('PIPELINE_NOT_FOUND', 404, 'Pipeline introuvable');

    return NextResponse.json({ pipeline });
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

    const pipeline = await prisma.pipeline.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: { stages: true },
    });

    if (!pipeline) return jsonError('PIPELINE_NOT_FOUND', 404, 'Pipeline introuvable');

    const json = await req.json().catch(() => null);
    const parsed = UpdatePipelineBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400, parsed.error.message);

    const { name, isDefault, stages } = parsed.data;

    try {
      const updated = await prisma.$transaction(async (tx) => {
        if (isDefault) {
          await tx.pipeline.updateMany({
            where: { organizationId: auth.organizationId, isDefault: true, id: { not: id } },
            data: { isDefault: false },
          });
        }

        const updateData: { name?: string; isDefault?: boolean } = {};
        if (name !== undefined) updateData.name = name;
        if (isDefault !== undefined) updateData.isDefault = isDefault;

        if (Object.keys(updateData).length > 0) {
          await tx.pipeline.update({
            where: { id },
            data: updateData,
          });
        }

        if (stages && stages.length > 0) {
          for (const stage of stages) {
            if (stage._delete && stage.id) {
              // Check if stage has opportunities
              const oppCount = await tx.opportunity.count({
                where: { stageId: stage.id },
              });
              if (oppCount > 0) {
                throw new Error(
                  `STAGE_HAS_OPPORTUNITIES: L'étape "${stage.name}" contient ${oppCount} opportunité(s). Veuillez d'abord les déplacer.`,
                );
              }
              await tx.pipelineStage.delete({
                where: { id: stage.id },
              });
            } else if (stage.id) {
              // Update existing stage
              await tx.pipelineStage.update({
                where: { id: stage.id },
                data: {
                  name: stage.name,
                  color: stage.color,
                  position: stage.position,
                  includeInFunnelChart: stage.includeInFunnelChart,
                  includeInStageDistribution: stage.includeInStageDistribution,
                  isWon: stage.isWon,
                  isLost: stage.isLost,
                },
              });
            } else {
              // Create new stage
              await tx.pipelineStage.create({
                data: {
                  pipelineId: id,
                  name: stage.name,
                  color: stage.color || '#0d9488',
                  position: stage.position,
                  includeInFunnelChart: stage.includeInFunnelChart ?? true,
                  includeInStageDistribution: stage.includeInStageDistribution ?? true,
                  isWon: stage.isWon ?? false,
                  isLost: stage.isLost ?? false,
                },
              });
            }
          }
        }

        return tx.pipeline.findUnique({
          where: { id },
          include: {
            stages: {
              orderBy: { position: 'asc' },
              include: {
                _count: { select: { opportunities: true } },
              },
            },
          },
        });
      });

      return NextResponse.json({ ok: true, pipeline: updated });
    } catch (err: unknown) {
      return jsonError(
        'PIPELINE_UPDATE_ERROR',
        400,
        err instanceof Error ? err.message : 'Erreur lors de la mise à jour',
      );
    }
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

    const pipeline = await prisma.pipeline.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!pipeline) return jsonError('PIPELINE_NOT_FOUND', 404, 'Pipeline introuvable');

    const totalPipelines = await prisma.pipeline.count({
      where: { organizationId: auth.organizationId },
    });

    if (totalPipelines <= 1) {
      return jsonError(
        'CANNOT_DELETE_LAST_PIPELINE',
        400,
        'Impossible de supprimer le seul pipeline restant',
      );
    }

    if (pipeline.isDefault) {
      return jsonError(
        'CANNOT_DELETE_DEFAULT_PIPELINE',
        400,
        'Définissez un autre pipeline par défaut avant de supprimer celui-ci',
      );
    }

    // Check if pipeline has opportunities
    const oppCount = await prisma.opportunity.count({
      where: { pipelineId: id },
    });

    if (oppCount > 0) {
      return jsonError(
        'PIPELINE_NOT_EMPTY',
        400,
        `Ce pipeline contient ${oppCount} opportunité(s). Déplacez-les avant de supprimer.`,
      );
    }

    await prisma.pipeline.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true });
  });
}
