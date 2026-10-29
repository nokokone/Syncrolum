import 'server-only';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';

/**
 * Ensure an Organization has a default sales pipeline. Idempotent — safe to
 * call on every page render until the UI lets a user create their own.
 *
 * The default pipeline mirrors the one used in the UI translations:
 * Lead → Qualified → Proposal → Negotiation → Won / Lost.
 */
export async function ensureDefaultPipeline(organizationId: string) {
  const existing = await prisma.pipeline.findFirst({
    where: { organizationId, isDefault: true },
  });
  if (existing) return existing;

  // Create pipeline + stages in a single transaction.
  const pipeline = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const p = await tx.pipeline.create({
      data: {
        organizationId,
        name: 'Default pipeline',
        isDefault: true,
      },
    });

    await tx.pipelineStage.createMany({
      data: [
        { pipelineId: p.id, position: 0, name: 'Lead', color: '#64748b' },
        { pipelineId: p.id, position: 1, name: 'Qualifié', color: '#06b6d4' },
        { pipelineId: p.id, position: 2, name: 'Proposition', color: '#3b82f6' },
        { pipelineId: p.id, position: 3, name: 'Négociation', color: '#a855f7' },
        {
          pipelineId: p.id,
          position: 4,
          name: 'Gagné',
          color: '#10b981',
          isWon: true,
        },
        {
          pipelineId: p.id,
          position: 5,
          name: 'Perdu',
          color: '#ef4444',
          isLost: true,
        },
      ],
    });

    return p;
  });

  return pipeline;
}
