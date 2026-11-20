export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { verifyCronSecret } from '@/lib/server/cron/auth';
import { refreshSocialTrends } from '@/lib/syncrolum/social/trends-fetcher';
import { evaluateAndSendTopicAlerts } from '@/lib/syncrolum/social/alert-dispatcher';
import { prisma } from '@/lib/server/prisma';
import { analyzeTopicKeyword } from '@/lib/syncrolum/social/topic-analyzer';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const unauthorized = verifyCronSecret(req);
    if (unauthorized) return unauthorized;

    const { searchParams } = new URL(req.url);
    const job = searchParams.get('job') || 'trends';
    const frequency = (searchParams.get('frequency') || 'DAILY').toUpperCase() as
      | 'DAILY'
      | 'WEEKLY';

    if (job === 'trends') {
      const regions = ['CI', 'FR', 'SN'];
      const results: Record<string, number> = {};

      for (const reg of regions) {
        try {
          const res = await refreshSocialTrends(reg);
          results[reg] = res.inserted;
        } catch (err) {
          log.warn(`[CronSocialIntelligence] Failed to refresh trends for ${reg}`, {
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }

      log.info('cron.social-intelligence.trends', { results });
      return NextResponse.json({ ok: true, job: 'trends', results });
    }

    if (job === 'alerts') {
      // 1. Actualise tous les topics liés aux alertes de cette fréquence
      const activeAlerts = await prisma.socialListeningAlert.findMany({
        where: { frequency, isActive: true },
        include: { topic: true },
      });

      const uniqueTopicIds = Array.from(new Set(activeAlerts.map((a) => a.topicId)));

      for (const topicId of uniqueTopicIds) {
        try {
          const topic = await prisma.socialListeningTopic.findUnique({ where: { id: topicId } });
          if (!topic) continue;

          const analysis = await analyzeTopicKeyword({
            title: topic.title,
            organizationId: topic.organizationId,
          });

          await prisma.socialListeningTopic.update({
            where: { id: topic.id },
            data: {
              previousMentions: topic.lastMentions,
              lastMentions: analysis.mentionsCount,
              previousNegativeMentions: topic.negativeMentions,
              negativeMentions: analysis.negativeMentions,
              sentimentScore: analysis.sentimentScore,
              topDriverNetwork: analysis.topDriverNetwork,
              topQuoteJson: analysis.topQuote,
              lastSyncedAt: new Date(),
            },
          });
        } catch (err) {
          log.warn(`[CronSocialIntelligence] Failed to sync topic ${topicId}`, {
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }

      // 2. Déclenche l'évaluation et l'expédition des emails
      const alertResults = await evaluateAndSendTopicAlerts(frequency);
      log.info('cron.social-intelligence.alerts', { frequency, alertResults });

      return NextResponse.json({ ok: true, job: 'alerts', frequency, alertResults });
    }

    return NextResponse.json(
      { error: 'INVALID_JOB', message: 'Paramètre ?job=trends ou ?job=alerts attendu' },
      { status: 400 },
    );
  });
}
