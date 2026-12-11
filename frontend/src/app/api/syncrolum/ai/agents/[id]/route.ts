export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { log } from '@/lib/server/observability/log';
import { QuotaGuard } from '@/lib/syncrolum/ai/pricing-and-quotas';

const UpdateAgentSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  role: z.string().optional(),
  modelProvider: z.enum(['openrouter', 'google']).optional(),
  modelId: z.string().optional(),
  systemPrompt: z.string().optional(),
  tone: z.string().optional(),
  ragThreshold: z.number().min(0.05).max(1.0).optional(),
  allowedTools: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
  folderIds: z.array(z.string()).optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const resolved = await requireUserAndOrg(req, { needCsrf: false });
    if (resolved instanceof NextResponse) return resolved;

    const agent = await prisma.aiAgent.findFirst({
      where: { id, organizationId: resolved.organizationId },
      include: {
        folderAccess: { include: { folder: true } },
      },
    });

    if (!agent) {
      return jsonError('NOT_FOUND', 404, 'Agent introuvable.');
    }

    return NextResponse.json({ ok: true, agent });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const resolved = await requireUserAndOrg(req, { needCsrf: true });
    if (resolved instanceof NextResponse) return resolved;

    const json = await req.json().catch(() => null);
    const parsed = UpdateAgentSchema.safeParse(json);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400, 'Données de mise à jour invalides.');
    }

    const existing = await prisma.aiAgent.findFirst({
      where: { id, organizationId: resolved.organizationId },
      select: { id: true },
    });

    if (!existing) {
      return jsonError('NOT_FOUND', 404, 'Agent introuvable.');
    }

    if (parsed.data.isActive === true) {
      const quotaCheck = await QuotaGuard.assertCanCreateOrActivateAgent(
        resolved.organizationId,
        existing.id,
      );
      if (!quotaCheck.allowed) {
        return jsonError('QUOTA_EXCEEDED', 403, quotaCheck.reason || "Limite d'agents atteinte.");
      }
    }

    if (parsed.data.modelId) {
      const modelCheck = await QuotaGuard.assertCanUseModel(
        resolved.organizationId,
        parsed.data.modelId,
      );
      if (!modelCheck.allowed) {
        return jsonError(
          'PLAN_UPGRADE_REQUIRED',
          403,
          modelCheck.reason || 'Modèle non autorisé pour votre plan.',
        );
      }
    }

    const { folderIds } = parsed.data;

    const dataToUpdate = {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
      ...(parsed.data.modelProvider !== undefined
        ? { modelProvider: parsed.data.modelProvider }
        : {}),
      ...(parsed.data.modelId !== undefined ? { modelId: parsed.data.modelId } : {}),
      ...(parsed.data.systemPrompt !== undefined ? { systemPrompt: parsed.data.systemPrompt } : {}),
      ...(parsed.data.tone !== undefined ? { tone: parsed.data.tone } : {}),
      ...(parsed.data.ragThreshold !== undefined ? { ragThreshold: parsed.data.ragThreshold } : {}),
      ...(parsed.data.allowedTools !== undefined ? { allowedTools: parsed.data.allowedTools } : {}),
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
    };

    try {
      const updated = await prisma.$transaction(async (tx) => {
        await tx.aiAgent.update({
          where: { id: existing.id },
          data: dataToUpdate,
        });

        if (folderIds !== undefined) {
          await tx.agentKnowledgeAccess.deleteMany({
            where: { agentId: existing.id },
          });

          if (folderIds.length > 0) {
            await tx.agentKnowledgeAccess.createMany({
              data: folderIds.map((folderId) => ({
                agentId: existing.id,
                folderId,
              })),
            });
          }
        }

        return tx.aiAgent.findUnique({
          where: { id: existing.id },
          include: { folderAccess: { include: { folder: true } } },
        });
      });

      return NextResponse.json({ ok: true, agent: updated });
    } catch (err) {
      log.error('[Agents API] Erreur mise à jour agent', {
        err,
        agentId: id,
        organizationId: resolved.organizationId,
      });
      return jsonError('UPDATE_FAILED', 500, "Impossible de mettre à jour l'agent.");
    }
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const resolved = await requireUserAndOrg(req, { needCsrf: true });
    if (resolved instanceof NextResponse) return resolved;

    const existing = await prisma.aiAgent.findFirst({
      where: { id, organizationId: resolved.organizationId },
      select: { id: true },
    });

    if (!existing) {
      return jsonError('NOT_FOUND', 404, 'Agent introuvable.');
    }

    await prisma.aiAgent.delete({
      where: { id: existing.id },
    });

    log.info('[Agents API] Agent supprimé', {
      agentId: id,
      organizationId: resolved.organizationId,
    });

    return NextResponse.json({ ok: true });
  });
}
