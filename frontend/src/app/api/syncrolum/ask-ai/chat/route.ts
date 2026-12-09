export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { enforceOrgRateLimit } from '@/lib/server/middleware/rate-limit-by-orgid';
import { processAskAiPrompt } from '@/lib/syncrolum/ai/ask-ai-engine';
import { executeAskAiTool } from '@/lib/syncrolum/ai/ask-ai-tools';
import { recordAiUsageAndDebitWallet } from '@/lib/syncrolum/ai/ai-billing';
import { emitMetric } from '@/lib/server/metrics';

const ChatSchema = z
  .object({
    message: z.string().trim().min(1).max(2000).optional(),
    prompt: z.string().trim().min(1).max(2000).optional(),
    conversationId: z.string().optional(),
    confirmAction: z
      .object({
        toolName: z.string(),
        args: z.record(z.string(), z.unknown()),
      })
      .optional(),
  })
  .refine((data) => Boolean(data.message || data.prompt || data.confirmAction), {
    message: 'Message, prompt ou confirmAction requis',
  });

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    // Garde-Fou 2 : Sécurité Multi-Tenant Stricte (auth.organizationId et auth.userId serveur)
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    // Fix E-06 : rate-limit per org sur les invocations AI (coût externalisé).
    const limited = await enforceOrgRateLimit(auth.organizationId, 'ai');
    if (limited) return limited;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400, 'Corps JSON invalide');
    }

    const parsed = ChatSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_ERROR', 400, 'Message invalide');
    }

    const { confirmAction, conversationId } = parsed.data;
    const rawMessage = (parsed.data.message || parsed.data.prompt)?.trim() || '';
    const userMessageContent = confirmAction
      ? `Action approuvée : ${confirmAction.toolName}`
      : rawMessage;

    // 1. Résolution ou création de la conversation (isolée par organizationId)
    let convId = conversationId;
    if (!convId) {
      const titleSnippet =
        userMessageContent.length > 40
          ? `${userMessageContent.slice(0, 37)}...`
          : userMessageContent;
      const newConv = await prisma.askAiConversation.create({
        data: {
          organizationId: auth.organizationId,
          userId: auth.userId,
          title: titleSnippet,
        },
      });
      convId = newConv.id;
    } else {
      // Vérification d'isolation multi-tenant stricte
      const existing = await prisma.askAiConversation.findUnique({
        where: { id: convId },
      });
      if (!existing || existing.organizationId !== auth.organizationId) {
        return jsonError('NOT_FOUND', 404, 'Conversation introuvable');
      }
    }

    // 2. Enregistrement du message utilisateur
    await prisma.askAiMessage.create({
      data: {
        conversationId: convId,
        role: 'user',
        content: userMessageContent,
      },
    });

    const startTime = Date.now();
    let replyText = '';
    let actionData: unknown = undefined;
    let toolExecuted: string | undefined = undefined;

    // 3. Garde-Fou 1 : Exécution ou Confirmation
    if (confirmAction) {
      // Exécution de l'action confirmée avec confirmed: true
      const toolResult = await executeAskAiTool(
        confirmAction.toolName,
        { ...confirmAction.args, confirmed: true },
        { organizationId: auth.organizationId, userId: auth.userId },
      );
      replyText = toolResult.message;
      actionData = toolResult.actionData;
      toolExecuted = toolResult.toolName;
    } else {
      // Inférence et dispatch standard (avec retour de carte de confirmation si outil d'écriture)
      const result = await processAskAiPrompt({
        prompt: rawMessage,
        organizationId: auth.organizationId,
        userId: auth.userId,
        conversationId: convId,
      });
      replyText = result.replyText;
      actionData = result.actionData;
      toolExecuted = result.toolExecuted;
    }
    const latencyMs = Date.now() - startTime;

    // 4. Enregistrement de la réponse assistant
    const assistantMessage = await prisma.askAiMessage.create({
      data: {
        conversationId: convId,
        role: 'assistant',
        content: replyText,
        actionData: actionData ? JSON.parse(JSON.stringify(actionData)) : undefined,
      },
    });

    // 5. Mise à jour de l'horodatage de la conversation
    await prisma.askAiConversation.update({
      where: { id: convId },
      data: { updatedAt: new Date() },
    });

    // 6. Garde-Fou 3 : Persistance & Facturation XOF transparente sur le Wallet (AiUsageLog)
    const promptTokens = Math.max(1, Math.ceil(userMessageContent.length / 4));
    const completionTokens = Math.max(1, Math.ceil(replyText.length / 4));
    const billing = await recordAiUsageAndDebitWallet({
      organizationId: auth.organizationId,
      promptTokens,
      completionTokens,
      latencyMs,
      description: toolExecuted
        ? `Exécution outil Copilote : ${toolExecuted}`
        : 'Inférence Syncrolum Ask AI Copilote',
    });

    // V5 §F-S7 — AI request metrics (keep cardinality low: no org id).
    emitMetric('ai.request', 1, { tool: toolExecuted ?? 'chat' });
    emitMetric('ai.latency_ms', latencyMs, { tool: toolExecuted ?? 'chat' });
    emitMetric('ai.tokens', promptTokens + completionTokens, { tool: toolExecuted ?? 'chat' });

    return NextResponse.json({
      ok: true,
      conversationId: convId,
      replyText,
      actionData,
      messageId: assistantMessage.id,
      assistantMessage: {
        id: assistantMessage.id,
        role: 'assistant',
        content: replyText,
        actionData,
        createdAt: assistantMessage.createdAt.toISOString(),
      },
      billing: {
        billedXof: billing.billedXof,
        totalTokens: billing.totalTokens,
      },
    });
  });
}
