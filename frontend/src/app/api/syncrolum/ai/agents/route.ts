export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { log } from '@/lib/server/observability/log';
import { QuotaGuard } from '@/lib/syncrolum/ai/pricing-and-quotas';
import {
  MLM_AGENT_TEMPLATES,
  findTemplateByKey,
  type AgentTemplateConfig,
} from '@/lib/syncrolum/ai/agent-templates';

export { MLM_AGENT_TEMPLATES };

const CreateAgentSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  role: z.string().default('ASSISTANT'),
  modelProvider: z.enum(['openrouter', 'google']).default('openrouter'),
  modelId: z.string().default('deepseek/deepseek-chat'),
  systemPrompt: z.string().default(''),
  tone: z.string().default('CHALEUREUX'),
  ragThreshold: z.number().min(0.05).max(1.0).default(0.35),
  allowedTools: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
  folderIds: z.array(z.string()).optional(),
  template: z.string().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const resolved = await requireUserAndOrg(req, { needCsrf: false });
    if (resolved instanceof NextResponse) return resolved;

    try {
      const agents = await prisma.aiAgent.findMany({
        where: { organizationId: resolved.organizationId },
        include: {
          folderAccess: {
            include: { folder: true },
          },
          _count: {
            select: { usageLogs: true },
          },
        },
        orderBy: { createdAt: 'asc' },
      });

      return NextResponse.json({
        ok: true,
        agents,
        templates: MLM_AGENT_TEMPLATES,
      });
    } catch (err) {
      log.error('[Agents API] Erreur récupération agents', {
        err,
        organizationId: resolved.organizationId,
      });
      return jsonError('INTERNAL_ERROR', 500, 'Impossible de récupérer les agents.');
    }
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const resolved = await requireUserAndOrg(req, { needCsrf: true });
    if (resolved instanceof NextResponse) return resolved;

    const json = await req.json().catch(() => null);
    const parsed = CreateAgentSchema.safeParse(json);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400, 'Paramètres de création invalides.');
    }

    const { template, folderIds = [] } = parsed.data;
    const tplData = template ? findTemplateByKey(template) : null;

    const name = parsed.data.name || tplData?.name || 'Nouvel Agent IA';
    const role = tplData?.role || parsed.data.role;
    const modelProvider = tplData?.modelProvider || parsed.data.modelProvider;
    const modelId = tplData?.modelId || parsed.data.modelId;
    const systemPrompt = parsed.data.systemPrompt || tplData?.systemPrompt || '';
    const tone = tplData?.tone || parsed.data.tone;
    const ragThreshold = tplData?.ragThreshold ?? parsed.data.ragThreshold;
    const allowedTools = tplData?.allowedTools ?? parsed.data.allowedTools;

    // Vérification des quotas du plan d'abonnement
    if (parsed.data.isActive) {
      const agentQuotaCheck = await QuotaGuard.assertCanCreateOrActivateAgent(
        resolved.organizationId,
      );
      if (!agentQuotaCheck.allowed) {
        return jsonError(
          'QUOTA_EXCEEDED',
          403,
          agentQuotaCheck.reason || "Limite d'agents atteinte.",
        );
      }
    }

    const modelQuotaCheck = await QuotaGuard.assertCanUseModel(resolved.organizationId, modelId);
    if (!modelQuotaCheck.allowed) {
      return jsonError(
        'PLAN_UPGRADE_REQUIRED',
        403,
        modelQuotaCheck.reason || 'Modèle non autorisé pour votre plan.',
      );
    }

    try {
      const agent = await prisma.$transaction(async (tx) => {
        const created = await tx.aiAgent.create({
          data: {
            organizationId: resolved.organizationId,
            name,
            role,
            modelProvider,
            modelId,
            systemPrompt,
            tone,
            ragThreshold,
            allowedTools,
            isActive: parsed.data.isActive,
          },
        });

        if (folderIds.length > 0) {
          await tx.agentKnowledgeAccess.createMany({
            data: folderIds.map((folderId) => ({
              agentId: created.id,
              folderId,
            })),
            skipDuplicates: true,
          });
        }

        return tx.aiAgent.findUnique({
          where: { id: created.id },
          include: { folderAccess: { include: { folder: true } } },
        });
      });

      log.info('[Agents API] Agent créé avec succès', {
        agentId: agent?.id,
        organizationId: resolved.organizationId,
      });

      return NextResponse.json({ ok: true, agent }, { status: 201 });
    } catch (err) {
      log.error('[Agents API] Erreur création agent', {
        err,
        organizationId: resolved.organizationId,
      });
      return jsonError('CREATE_FAILED', 500, "Impossible de créer l'agent.");
    }
  });
}
