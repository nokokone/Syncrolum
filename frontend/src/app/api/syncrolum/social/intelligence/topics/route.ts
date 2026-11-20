export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { getSocialSearchQuota } from '@/lib/syncrolum/social/quota';
import { analyzeTopicKeyword } from '@/lib/syncrolum/social/topic-analyzer';

const MAX_SAVED_TOPICS = 25;

const CreateTopicSchema = z.object({
  title: z.string().trim().min(1).max(100),
  networks: z.array(z.string()).optional(),
  alertConfig: z
    .object({
      name: z.string().optional(),
      watchedMetrics: z.array(z.string()).optional(),
      sensitivity: z.enum(['MAJOR_SPIKES', 'BALANCED', 'CATCH_ALL']).default('BALANCED'),
      frequency: z.enum(['DAILY', 'WEEKLY']).default('DAILY'),
      recipientEmails: z.array(z.string().email()).optional(),
    })
    .optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const [topics, count, quota] = await Promise.all([
      prisma.socialListeningTopic.findMany({
        where: { organizationId: auth.organizationId },
        include: { alerts: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.socialListeningTopic.count({
        where: { organizationId: auth.organizationId },
      }),
      getSocialSearchQuota(auth.organizationId),
    ]);

    return NextResponse.json({
      topics,
      savedCount: count,
      maxAllowed: MAX_SAVED_TOPICS,
      quota,
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const count = await prisma.socialListeningTopic.count({
      where: { organizationId: auth.organizationId },
    });

    if (count >= MAX_SAVED_TOPICS) {
      return jsonError(
        'LIMIT_REACHED',
        400,
        `Limite de ${MAX_SAVED_TOPICS} sujets atteinte pour cette organisation. Veuillez en supprimer un pour continuer.`,
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400, 'Corps JSON invalide');
    }

    const parsed = CreateTopicSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_ERROR', 400, 'Données invalides');
    }

    const { title, networks, alertConfig } = parsed.data;

    // Analyse préliminaire pour initialiser les scores
    const initialAnalysis = await analyzeTopicKeyword({
      title,
      ...(networks ? { networks } : {}),
      organizationId: auth.organizationId,
    });

    const topic = await prisma.socialListeningTopic.create({
      data: {
        organizationId: auth.organizationId,
        createdById: auth.userId,
        title,
        networks: networks || ['GOOGLE', 'YOUTUBE', 'FACEBOOK', 'INSTAGRAM'],
        lastMentions: initialAnalysis.mentionsCount,
        previousMentions: initialAnalysis.mentionsCount,
        sentimentScore: initialAnalysis.sentimentScore,
        negativeMentions: initialAnalysis.negativeMentions,
        previousNegativeMentions: initialAnalysis.negativeMentions,
        topDriverNetwork: initialAnalysis.topDriverNetwork,
        topQuoteJson: initialAnalysis.topQuote,
        lastSyncedAt: new Date(),
        ...(alertConfig
          ? {
              alerts: {
                create: {
                  name: alertConfig.name || `Alerte ${title}`,
                  watchedMetrics: alertConfig.watchedMetrics || ['MENTIONS', 'NEGATIVE_SENTIMENT'],
                  sensitivity: alertConfig.sensitivity,
                  frequency: alertConfig.frequency,
                  recipientEmails: alertConfig.recipientEmails || [],
                },
              },
            }
          : {}),
      },
      include: { alerts: true },
    });

    const quota = await getSocialSearchQuota(auth.organizationId);

    return NextResponse.json({
      ok: true,
      topic,
      savedCount: count + 1,
      maxAllowed: MAX_SAVED_TOPICS,
      quota,
    });
  });
}
