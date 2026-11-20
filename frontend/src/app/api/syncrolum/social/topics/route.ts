export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { getSocialSearchQuota, incrementSocialSearchQuota } from '@/lib/syncrolum/social/quota';
import { syncSocialListeningTopic } from '@/lib/syncrolum/social/sentiment-analyzer';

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

    const [topics, quota] = await Promise.all([
      prisma.socialListeningTopic.findMany({
        where: { organizationId: auth.organizationId },
        include: {
          alerts: {
            orderBy: { createdAt: 'desc' },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      getSocialSearchQuota(auth.organizationId),
    ]);

    return NextResponse.json({
      topics: topics.map((t) => ({
        id: t.id,
        title: t.title,
        networks: t.networks as string[],
        createdById: t.createdById,
        lastMentions: t.lastMentions,
        sentimentScore: t.sentimentScore,
        lastSyncedAt: t.lastSyncedAt ? t.lastSyncedAt.toISOString() : null,
        createdAt: t.createdAt.toISOString(),
        alerts: t.alerts.map((a) => ({
          id: a.id,
          name: a.name,
          watchedMetrics: a.watchedMetrics as string[],
          sensitivity: a.sensitivity,
          frequency: a.frequency,
          recipientEmails: a.recipientEmails as string[],
          isActive: a.isActive,
          lastTriggeredAt: a.lastTriggeredAt ? a.lastTriggeredAt.toISOString() : null,
          createdAt: a.createdAt.toISOString(),
        })),
      })),
      quota,
      searchesUsedToday: quota.usedToday,
      totalSearchesLimit: quota.limit,
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateTopicSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    // Quota check
    const quota = await incrementSocialSearchQuota(auth.organizationId);
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error: 'QUOTA_EXCEEDED',
          message: 'Quota journalier de 100 recherches/sujets atteint pour aujourd’hui.',
          quota,
        },
        { status: 429 },
      );
    }

    const count = await prisma.socialListeningTopic.count({
      where: { organizationId: auth.organizationId },
    });

    if (count >= 25) {
      return NextResponse.json(
        {
          error: 'LIMIT_REACHED',
          message: 'Limite maximale de 25 sujets de veille atteinte.',
        },
        { status: 400 },
      );
    }

    const { title, networks, alertConfig } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { name: true, email: true },
    });

    const defaultEmail = user?.email || 'leader@syncrolum.com';

    // Atomically create topic + initial default alert
    const topic = await prisma.socialListeningTopic.create({
      data: {
        organizationId: auth.organizationId,
        createdById: auth.userId,
        title,
        networks: networks || ['GOOGLE', 'YOUTUBE', 'FACEBOOK', 'INSTAGRAM'],
        lastMentions: 142,
        sentimentScore: 68,
        alerts: {
          create: {
            name: alertConfig?.name || `Alerte ${title}`,
            watchedMetrics: alertConfig?.watchedMetrics || ['MENTIONS', 'NEGATIVE_SENTIMENT'],
            sensitivity: alertConfig?.sensitivity || 'BALANCED',
            frequency: alertConfig?.frequency || 'DAILY',
            recipientEmails: alertConfig?.recipientEmails || [defaultEmail],
            isActive: true,
          },
        },
      },
      include: {
        alerts: true,
      },
    });

    // Déclenche en arrière-plan la première synchronisation gratuite pour ce sujet
    syncSocialListeningTopic(topic.id, auth.organizationId).catch(() => null);

    return NextResponse.json({ ok: true, topic, quota });
  });
}
