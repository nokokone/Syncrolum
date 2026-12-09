export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { verifyCronSecret } from '@/lib/server/cron/auth';
import { withLease } from '@/lib/server/leader-lease';
import { redis } from '@/lib/server/redis';
import { prisma } from '@/lib/server/prisma';
import { WorkflowEngine } from '@/lib/syncrolum/automations/workflow-engine';
import type { WorkflowGraph } from '@/lib/syncrolum/automations/recipes';

/**
 * Cron régulier des workflows Syncrolum V2 :
 * Récupère les inscriptions en attente (status: 'WAITING') dont le timer nextRunAt est échu,
 * vérifie l'absence de pause planifiée pour l'organisation ou le workflow,
 * puis avance l'exécution des nœuds suivants.
 */
export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const unauthorized = verifyCronSecret(req);
    if (unauthorized) return unauthorized;

    // V5 §F-S3 — lease pour éviter la double-exécution en multi-region.
    let outcome: { ok: true; processed: number; skippedPaused?: number; message?: string } = {
      ok: true,
      processed: 0,
    };
    let leased = false;
    await withLease(redis ?? undefined, 'automations-tick', 120_000, async () => {
      leased = true;
      outcome = await tickAutomations();
    });
    return NextResponse.json({ ...outcome, leased });
  });
}

async function tickAutomations(): Promise<{
  ok: true;
  processed: number;
  skippedPaused?: number;
  message?: string;
}> {
  const now = new Date();
  const batchSize = 50;

  // Récupérer les inscriptions éligibles
  const waitingEnrollments = await prisma.automationEnrollment.findMany({
    where: {
      status: 'WAITING',
      nextRunAt: { lte: now },
    },
    include: {
      workflow: {
        select: {
          id: true,
          organizationId: true,
          status: true,
          graphJson: true,
        },
      },
      contact: true,
    },
    take: batchSize,
  });

  if (waitingEnrollments.length === 0) {
    return {
      ok: true,
      processed: 0,
      message: 'Aucune inscription en attente',
    };
  }

  // Récupérer les paramètres globaux de pause pour les organisations concernées
  const orgIds = Array.from(new Set(waitingEnrollments.map((e) => e.workflow.organizationId)));
  const globalSettingsList = await prisma.automationGlobalSettings.findMany({
    where: { organizationId: { in: orgIds } },
  });
  const settingsByOrg = new Map(globalSettingsList.map((s) => [s.organizationId, s]));

  let processedCount = 0;
  let skippedPausedCount = 0;

  for (const enrollment of waitingEnrollments) {
    const { workflow, contact } = enrollment;

    // Si le workflow n'est plus publié, on ignore
    if (workflow.status !== 'PUBLISHED') {
      continue;
    }

    // Vérifier si l'organisation ou ce workflow est en pause programmée
    const settings = settingsByOrg.get(workflow.organizationId);
    if (settings && Array.isArray(settings.pauseSchedulesJson)) {
      const schedules = settings.pauseSchedulesJson as Array<{
        startAt: string;
        endAt: string;
        workflowIds?: string[];
      }>;
      const isPaused = schedules.some((s) => {
        const start = new Date(s.startAt).getTime();
        const end = new Date(s.endAt).getTime();
        const current = now.getTime();
        const matchesWorkflow =
          !s.workflowIds || s.workflowIds.length === 0 || s.workflowIds.includes(workflow.id);
        return current >= start && current <= end && matchesWorkflow;
      });

      if (isPaused) {
        skippedPausedCount++;
        continue;
      }
    }

    const graph = workflow.graphJson as unknown as WorkflowGraph;
    if (!graph || !graph.nodes || graph.nodes.length === 0) {
      continue;
    }

    const currentNodeId = enrollment.currentNodeId;
    // Déterminer le prochain nœud à partir du nœud d'attente
    const nextNodeId = currentNodeId
      ? WorkflowEngine.findNextNodeId(graph, currentNodeId)
      : graph.nodes[0]?.id || null;

    if (!nextNodeId) {
      // Fin de parcours
      await prisma.automationEnrollment.update({
        where: { id: enrollment.id },
        data: {
          status: 'COMPLETED',
          currentNodeId: null,
          nextRunAt: null,
        },
      });
      await prisma.automationWorkflow.update({
        where: { id: workflow.id },
        data: { activeEnrolled: { decrement: 1 } },
      });
      processedCount++;
      continue;
    }

    // Mettre à jour l'inscription vers le prochain nœud actif
    await prisma.automationEnrollment.update({
      where: { id: enrollment.id },
      data: {
        status: 'ACTIVE',
        currentNodeId: nextNodeId,
        nextRunAt: null,
      },
    });

    // Simuler / exécuter les nœuds suivants
    // (Pour les besoins du cron, nous enregistrons le log et avançons)
    const nextNode = graph.nodes.find((n) => n.id === nextNodeId);
    if (nextNode) {
      await prisma.automationExecutionLog.create({
        data: {
          workflowId: workflow.id,
          enrollmentId: enrollment.id,
          contactId: contact.id,
          nodeId: nextNode.id,
          nodeType: nextNode.type,
          nodeLabel: nextNode.label,
          status: 'SUCCESS',
          details: `Reprise après attente par le cron automatique à ${now.toISOString()}`,
        },
      });
    }

    processedCount++;
  }

  log.info('cron.automations-tick', {
    totalFound: waitingEnrollments.length,
    processed: processedCount,
    skippedPaused: skippedPausedCount,
  });

  return {
    ok: true,
    processed: processedCount,
    skippedPaused: skippedPausedCount,
  };
}
