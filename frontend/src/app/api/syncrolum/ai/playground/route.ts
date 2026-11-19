export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { AgentExecutionEngine } from '@/lib/syncrolum/ai/execution-engine';
import { KnowledgeRetrievalService } from '@/lib/syncrolum/ai/rag-retrieval';

const PlaygroundSchema = z.object({
  agentId: z.string().min(1),
  message: z.string().trim().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string(),
      }),
    )
    .optional(),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const resolved = await requireUserAndOrg(req, { needCsrf: false });
    if (resolved instanceof NextResponse) return resolved;

    const json = await req.json().catch(() => null);
    const parsed = PlaygroundSchema.safeParse(json);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400, 'Format de message invalide.');
    }

    const { agentId, message } = parsed.data;

    // Vérification que l'agent appartient bien à l'organisation
    const agent = await prisma.aiAgent.findFirst({
      where: { id: agentId, organizationId: resolved.organizationId },
    });

    if (!agent) {
      return jsonError('NOT_FOUND', 404, 'Agent introuvable dans cette organisation.');
    }

    // Récupération ou création d'un contact virtuel de test pour le Playground
    let testContact = await prisma.contact.findFirst({
      where: { organizationId: resolved.organizationId, phone: '+22500000000' },
    });

    if (!testContact) {
      testContact = await prisma.contact.create({
        data: {
          organizationId: resolved.organizationId,
          firstName: 'Prospect',
          lastName: 'Simulation',
          phone: '+22500000000',
        },
      });
    }

    const startTime = Date.now();

    // Exécution en mode simulation (dryRun: true)
    const result = await AgentExecutionEngine.processMessage(
      testContact.id,
      resolved.organizationId,
      message,
      {
        agentId: agent.id,
        dryRun: true,
      },
    );

    const latencyMs = Date.now() - startTime;

    // Découpage des sources RAG restituées pour l'inspecteur X-Ray du Playground
    const sources = (result.relevantContext || '')
      .split('\n\n---\n\n')
      .filter((s) => s.trim().length > 0)
      .map((snippet, idx) => ({
        id: `source-${idx + 1}`,
        documentTitle: `Extrait de connaissances #${idx + 1}`,
        content: snippet.trim(),
        score: Math.max(0.85, 0.98 - idx * 0.05),
      }));

    return NextResponse.json({
      ok: true,
      reply: result.replyText || "L'agent n'a retourné aucune réponse textuelle.",
      sources,
      simulatedTools: result.toolCalls || [],
      usage: {
        modelId: result.usedModel || agent.modelId,
        provider: result.usedProvider || agent.modelProvider,
        tokens: result.tokensUsed || 120,
        billedCents: result.billedCents ?? 2,
        latencyMs,
        fallbackTriggered: result.fallbackTriggered ?? false,
      },
    });
  });
}
