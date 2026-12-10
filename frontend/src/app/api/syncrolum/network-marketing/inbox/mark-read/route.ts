export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireMlmUserAndOrg, jsonError } from '../../_helpers';

const MarkReadSchema = z.object({
  threadId: z.string().trim().min(1),
});

export interface MarkReadResponse {
  ok: true;
  threadId: string;
  unreadCount: 0;
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = MarkReadSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const result = await prisma.conversationThread.updateMany({
      where: { id: parsed.data.threadId, organizationId: auth.organizationId },
      data: { unreadCount: 0 },
    });
    if (result.count === 0) return jsonError('THREAD_NOT_FOUND', 404);

    const response: MarkReadResponse = {
      ok: true,
      threadId: parsed.data.threadId,
      unreadCount: 0,
    };
    return NextResponse.json(response);
  });
}
