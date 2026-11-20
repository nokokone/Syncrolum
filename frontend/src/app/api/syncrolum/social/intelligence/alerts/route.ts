export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const CreateAlertSchema = z.object({
  topicId: z.string().uuid(),
  name: z.string().trim().min(1).max(100),
  watchedMetrics: z.array(z.string()).default(['MENTIONS', 'NEGATIVE_SENTIMENT']),
  sensitivity: z.enum(['MAJOR_SPIKES', 'BALANCED', 'CATCH_ALL']).default('BALANCED'),
  frequency: z.enum(['DAILY', 'WEEKLY']).default('DAILY'),
  recipientEmails: z.array(z.string().email()).min(1),
  isActive: z.boolean().default(true),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400, 'Corps JSON invalide');
    }

    const parsed = CreateAlertSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_ERROR', 400, 'Données invalides');
    }

    const { topicId, name, watchedMetrics, sensitivity, frequency, recipientEmails, isActive } =
      parsed.data;

    // Vérifier que le topic appartient bien à l'organisation
    const topic = await prisma.socialListeningTopic.findUnique({
      where: { id: topicId },
    });

    if (!topic || topic.organizationId !== auth.organizationId) {
      return jsonError('NOT_FOUND', 404, 'Sujet introuvable');
    }

    const alert = await prisma.socialListeningAlert.create({
      data: {
        topicId,
        name,
        watchedMetrics,
        sensitivity,
        frequency,
        recipientEmails,
        isActive,
      },
    });

    return NextResponse.json({ ok: true, alert });
  });
}
