export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireMlmUserAndOrg, jsonError } from '../../_helpers';

const ReplySchema = z.object({
  threadId: z.string().trim().min(1),
  body: z.string().trim().min(1).max(4000),
  channel: z.enum(['SMS', 'WHATSAPP', 'EMAIL', 'INTERNAL']).optional(),
});

export interface ReplyResponse {
  ok: true;
  message: {
    id: string;
    threadId: string;
    channel: string;
    direction: 'OUTBOUND';
    body: string;
    status: string;
    createdAt: string;
  };
  thread: {
    id: string;
    unreadCount: number;
    lastMessageAt: string;
    lastMessagePreview: string;
    lastChannel: string;
  };
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = ReplySchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const data = parsed.data;

    const thread = await prisma.conversationThread.findFirst({
      where: { id: data.threadId, organizationId: auth.organizationId },
      select: { id: true, contactId: true, lastChannel: true },
    });
    if (!thread) return jsonError('THREAD_NOT_FOUND', 404);

    const channel = data.channel ?? thread.lastChannel ?? 'WHATSAPP';
    const now = new Date();
    const preview = data.body.slice(0, 160);

    const [message, updated] = await prisma.$transaction([
      prisma.conversationMessage.create({
        data: {
          organizationId: auth.organizationId,
          threadId: thread.id,
          contactId: thread.contactId,
          channel,
          direction: 'OUTBOUND',
          body: data.body,
          status: 'SENT',
          sentById: auth.userId,
        },
        select: { id: true, createdAt: true, channel: true, status: true },
      }),
      prisma.conversationThread.update({
        where: { id: thread.id },
        data: {
          lastMessageAt: now,
          lastMessagePreview: preview,
          lastChannel: channel,
          unreadCount: 0,
          status: 'OPEN',
        },
        select: {
          id: true,
          unreadCount: true,
          lastMessageAt: true,
          lastMessagePreview: true,
          lastChannel: true,
        },
      }),
    ]);

    const response: ReplyResponse = {
      ok: true,
      message: {
        id: message.id,
        threadId: thread.id,
        channel: message.channel,
        direction: 'OUTBOUND',
        body: data.body,
        status: message.status,
        createdAt: message.createdAt.toISOString(),
      },
      thread: {
        id: updated.id,
        unreadCount: updated.unreadCount,
        lastMessageAt: (updated.lastMessageAt ?? now).toISOString(),
        lastMessagePreview: updated.lastMessagePreview ?? preview,
        lastChannel: updated.lastChannel,
      },
    };
    return NextResponse.json(response);
  });
}
