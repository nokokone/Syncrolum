export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { processAskAiPrompt } from '@/lib/syncrolum/ai/ask-ai-engine';

const ChatSchema = z
  .object({
    message: z.string().trim().min(1).max(2000).optional(),
    prompt: z.string().trim().min(1).max(2000).optional(),
    conversationId: z.string().optional(),
  })
  .refine((data) => Boolean(data.message || data.prompt), {
    message: 'Message ou prompt requis',
  });

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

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

    const message = (parsed.data.message || parsed.data.prompt)!.trim();
    const { conversationId } = parsed.data;

    // 1. Résolution ou création de la conversation
    let convId = conversationId;
    if (!convId) {
      const titleSnippet = message.length > 40 ? `${message.slice(0, 37)}...` : message;
      const newConv = await prisma.askAiConversation.create({
        data: {
          organizationId: auth.organizationId,
          userId: auth.userId,
          title: titleSnippet,
        },
      });
      convId = newConv.id;
    } else {
      // Vérification que la conversation appartient à l'organisation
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
        content: message,
      },
    });

    // 3. Exécution par le moteur Ask AI
    const result = await processAskAiPrompt({
      prompt: message,
      organizationId: auth.organizationId,
      userId: auth.userId,
      conversationId: convId,
    });

    // 4. Enregistrement de la réponse assistant
    const assistantMessage = await prisma.askAiMessage.create({
      data: {
        conversationId: convId,
        role: 'assistant',
        content: result.replyText,
        actionData: result.actionData ? JSON.parse(JSON.stringify(result.actionData)) : undefined,
      },
    });

    // 5. Mise à jour de la date de la conversation
    await prisma.askAiConversation.update({
      where: { id: convId },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json({
      ok: true,
      conversationId: convId,
      replyText: result.replyText,
      actionData: result.actionData,
      messageId: assistantMessage.id,
    });
  });
}
