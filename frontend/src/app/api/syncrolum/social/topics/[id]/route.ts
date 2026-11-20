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
      watchedMetrics: z.array(z.string()).optional(),
      sensitivity: z.enum(['MAJOR_SPIKES', 'BALANCED', 'CATCH_ALL']).optional(),
      frequency: z.enum(['DAILY', 'WEEKLY']).optional(),
      recipientEmails: z.array(z.string().email()).optional(),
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

    const topic = await prisma.socialListeningTopic.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: { alerts: true },
    });

    if (!topic) {
      return jsonError('NOT_FOUND', 404);
    }

    await prisma.socialListeningTopic.update({
      where: { id },
      data: {
        ...(parsed.data.title ? { title: parsed.data.title } : {}),
        ...(parsed.data.networks ? { networks: parsed.data.networks } : {}),
      },
    });

    // Update alert if provided
    if (parsed.data.alertConfig) {
      const firstAlert = topic.alerts[0];
      const alertData = {
        name: parsed.data.alertConfig.name ?? firstAlert?.name ?? `Alerte ${topic.title}`,
        watchedMetrics: parsed.data.alertConfig.watchedMetrics ??
          firstAlert?.watchedMetrics ?? ['MENTIONS', 'NEGATIVE_SENTIMENT'],
        sensitivity: parsed.data.alertConfig.sensitivity ?? firstAlert?.sensitivity ?? 'BALANCED',
        frequency: parsed.data.alertConfig.frequency ?? firstAlert?.frequency ?? 'DAILY',
        recipientEmails:
          parsed.data.alertConfig.recipientEmails ?? firstAlert?.recipientEmails ?? [],
      };

      if (firstAlert) {
        await prisma.socialListeningAlert.update({
          where: { id: firstAlert.id },
          data: alertData,
        });
      } else {
        await prisma.socialListeningAlert.create({
          data: {
            topicId: topic.id,
            ...alertData,
          },
        });
      }
    }

    const refreshed = await prisma.socialListeningTopic.findUnique({
      where: { id },
      include: { alerts: true },
    });

    return NextResponse.json({ ok: true, topic: refreshed });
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

    const topic = await prisma.socialListeningTopic.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!topic) {
      return jsonError('NOT_FOUND', 404);
    }

    await prisma.socialListeningTopic.delete({ where: { id } });

    return NextResponse.json({ ok: true });
  });
}
