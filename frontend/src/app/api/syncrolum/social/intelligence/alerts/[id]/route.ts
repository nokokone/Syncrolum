export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

const PatchAlertSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  watchedMetrics: z.array(z.string()).optional(),
  sensitivity: z.enum(['MAJOR_SPIKES', 'BALANCED', 'CATCH_ALL']).optional(),
  frequency: z.enum(['DAILY', 'WEEKLY']).optional(),
  recipientEmails: z.array(z.string().email()).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const alert = await prisma.socialListeningAlert.findUnique({
      where: { id },
      include: { topic: true },
    });

    if (!alert || alert.topic.organizationId !== auth.organizationId) {
      return jsonError('NOT_FOUND', 404, 'Alerte introuvable');
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400, 'Corps JSON invalide');
    }

    const parsed = PatchAlertSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_ERROR', 400, 'Données invalides');
    }

    const updated = await prisma.socialListeningAlert.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined && { name: parsed.data.name }),
        ...(parsed.data.watchedMetrics !== undefined && {
          watchedMetrics: parsed.data.watchedMetrics,
        }),
        ...(parsed.data.sensitivity !== undefined && { sensitivity: parsed.data.sensitivity }),
        ...(parsed.data.frequency !== undefined && { frequency: parsed.data.frequency }),
        ...(parsed.data.recipientEmails !== undefined && {
          recipientEmails: parsed.data.recipientEmails,
        }),
        ...(parsed.data.isActive !== undefined && { isActive: parsed.data.isActive }),
      },
    });

    return NextResponse.json({ ok: true, alert: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const alert = await prisma.socialListeningAlert.findUnique({
      where: { id },
      include: { topic: true },
    });

    if (!alert || alert.topic.organizationId !== auth.organizationId) {
      return jsonError('NOT_FOUND', 404, 'Alerte introuvable');
    }

    await prisma.socialListeningAlert.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true, deletedId: id });
  });
}
