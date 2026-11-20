export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const UpdateTopicSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  networks: z.array(z.string()).optional(),
  alertConfig: z
    .object({
      name: z.string().optional(),
      whatToWatch: z.string().optional(),
      sensitivity: z.enum(['MAJOR_SPIKES', 'BALANCED', 'CATCH_EVERYTHING']).optional(),
      frequency: z.enum(['DAILY', 'WEEKLY']).optional(),
      sendTo: z.string().email().optional(),
    })
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = UpdateTopicSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const topic = await prisma.socialTopic.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!topic) {
      return jsonError('NOT_FOUND', 404);
    }

    const updated = await prisma.socialTopic.update({
      where: { id },
      data: {
        ...(parsed.data.title ? { title: parsed.data.title } : {}),
        ...(parsed.data.networks ? { networks: parsed.data.networks } : {}),
        ...(parsed.data.alertConfig ? { alertConfig: parsed.data.alertConfig } : {}),
      },
    });

    return NextResponse.json({ ok: true, topic: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const topic = await prisma.socialTopic.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!topic) {
      return jsonError('NOT_FOUND', 404);
    }

    await prisma.socialTopic.delete({ where: { id } });

    return NextResponse.json({ ok: true });
  });
}
