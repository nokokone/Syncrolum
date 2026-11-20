import { prisma } from '@/lib/server/prisma';
import { sendTransactionalEmail } from '@/lib/syncrolum/email/email-engine';
import { log } from '@/lib/server/observability/log';

export interface AlertEvaluationResult {
  shouldTrigger: boolean;
  deltaMentionsPercent: number;
  deltaNegativePercent: number;
  thresholdPercent: number;
}

/**
 * Fonction pure de décision de déclenchement selon les seuils du Master Prompt
 * - MAJOR_SPIKES: ±50 %
 * - BALANCED: ±25 %
 * - CATCH_ALL: ±10 %
 */
export function evaluateAlertThresholds(params: {
  sensitivity: string;
  previousMentions: number;
  lastMentions: number;
  previousNegativeMentions?: number;
  negativeMentions?: number;
}): AlertEvaluationResult {
  const {
    sensitivity,
    previousMentions,
    lastMentions,
    previousNegativeMentions = 0,
    negativeMentions = 0,
  } = params;

  let thresholdPercent = 25; // BALANCED par défaut
  if (sensitivity === 'MAJOR_SPIKES') thresholdPercent = 50;
  if (sensitivity === 'CATCH_ALL') thresholdPercent = 10;

  const baseMentions = Math.max(1, previousMentions);
  const deltaMentionsPercent = Math.round(((lastMentions - previousMentions) / baseMentions) * 100);

  const baseNeg = Math.max(1, previousNegativeMentions);
  const deltaNegativePercent = Math.round(
    ((negativeMentions - previousNegativeMentions) / baseNeg) * 100,
  );

  const shouldTrigger =
    Math.abs(deltaMentionsPercent) >= thresholdPercent ||
    Math.abs(deltaNegativePercent) >= thresholdPercent;

  return {
    shouldTrigger,
    deltaMentionsPercent,
    deltaNegativePercent,
    thresholdPercent,
  };
}

/**
 * Génère le template HTML responsive pour l'alerte email
 */
function renderAlertHtml(params: {
  topicTitle: string;
  sensitivity: string;
  deltaMentionsPercent: number;
  lastMentions: number;
  negativeMentions: number;
  topDriverNetwork?: string | undefined;
  topQuote?: { author: string; text: string; reactions: string; reposts: string } | undefined;
}): string {
  const {
    topicTitle,
    sensitivity,
    deltaMentionsPercent,
    lastMentions,
    negativeMentions,
    topDriverNetwork = 'LinkedIn',
    topQuote,
  } = params;

  const sign = deltaMentionsPercent > 0 ? '+' : '';
  const isUp = deltaMentionsPercent >= 0;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Alerte Social Intelligence</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #0f172a;">
  <div style="max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
    <div style="background: #2563eb; padding: 20px 24px; color: #ffffff;">
      <h2 style="margin: 0; font-size: 18px; font-weight: 800;">1 pic détecté pour &quot;${topicTitle}&quot;</h2>
      <p style="margin: 4px 0 0 0; font-size: 12px; opacity: 0.9;">Social Intelligence · Sensibilité ${sensitivity} (±${sensitivity === 'MAJOR_SPIKES' ? '50' : sensitivity === 'BALANCED' ? '25' : '10'}%)</p>
    </div>

    <div style="padding: 24px;">
      <!-- BIGGEST MOVER -->
      <div style="background: #fff5f5; border: 1px solid #fecdd3; border-radius: 12px; padding: 18px; margin-bottom: 20px;">
        <span style="font-size: 11px; font-weight: 800; color: #e11d48; text-transform: uppercase; letter-spacing: 0.05em; display: block;">BIGGEST MOVER</span>
        <div style="font-size: 14px; font-weight: 700; color: #1e293b; margin-top: 4px;">Volume de mentions & Sentiment</div>
        <div style="font-size: 28px; font-weight: 900; color: #0f172a; margin: 8px 0 4px 0;">
          ${lastMentions} <span style="font-size: 13px; font-weight: 500; color: #64748b;">mentions (${negativeMentions} négatives)</span>
        </div>
        <div style="font-size: 12px; font-weight: 700; color: ${isUp ? '#e11d48' : '#059669'};">
          ${isUp ? '↑' : '↓'} ${sign}${deltaMentionsPercent}% par rapport à la période précédente
        </div>
      </div>

      <!-- WHAT'S DRIVING IT -->
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; margin-bottom: 20px;">
        <span style="font-size: 11px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; display: block;">WHAT'S DRIVING IT</span>
        <div style="font-size: 13px; font-weight: 700; color: #0f172a; margin: 6px 0 12px 0;">
          ${topDriverNetwork} est le principal réseau moteur
        </div>
        ${
          topQuote
            ? `
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; font-size: 12px; line-height: 1.5; color: #334155;">
          <p style="margin: 0 0 6px 0; font-style: italic;">&quot;${topQuote.text}&quot;</p>
          <div style="font-size: 10px; color: #94a3b8; font-weight: 600;">
            ${topQuote.author} · ${topQuote.reactions} réactions · ${topQuote.reposts} partages
          </div>
        </div>
        `
            : ''
        }
      </div>

      <div style="text-align: center; margin-top: 24px;">
        <a href="https://app.syncrolum.com/app/social" style="background: #2563eb; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-size: 12px; font-weight: 700; display: inline-block;">
          Voir dans Syncrolum Social Intelligence →
        </a>
      </div>
    </div>
  </div>
</body>
</html>
`;
}

/**
 * Évalue et expédie les alertes actives pour une fréquence donnée (DAILY ou WEEKLY)
 */
export async function evaluateAndSendTopicAlerts(frequency: 'DAILY' | 'WEEKLY' = 'DAILY'): Promise<{
  processed: number;
  triggered: number;
}> {
  const alerts = await prisma.socialListeningAlert.findMany({
    where: {
      frequency,
      isActive: true,
    },
    include: {
      topic: {
        include: {
          organization: true,
        },
      },
    },
  });

  let processed = 0;
  let triggered = 0;

  for (const alert of alerts) {
    processed++;
    const { topic } = alert;
    if (!topic) continue;

    const evalResult = evaluateAlertThresholds({
      sensitivity: alert.sensitivity,
      previousMentions: topic.previousMentions,
      lastMentions: topic.lastMentions,
      previousNegativeMentions: topic.previousNegativeMentions,
      negativeMentions: topic.negativeMentions,
    });

    if (evalResult.shouldTrigger) {
      const recipients = (alert.recipientEmails as string[]) || [];
      if (recipients.length > 0) {
        const topQuote = topic.topQuoteJson as
          | { author: string; text: string; reactions: string; reposts: string }
          | undefined;

        const html = renderAlertHtml({
          topicTitle: topic.title,
          sensitivity: alert.sensitivity,
          deltaMentionsPercent: evalResult.deltaMentionsPercent,
          lastMentions: topic.lastMentions,
          negativeMentions: topic.negativeMentions,
          topDriverNetwork: topic.topDriverNetwork ?? 'LinkedIn',
          topQuote,
        });

        for (const recipient of recipients) {
          try {
            await sendTransactionalEmail({
              organizationId: topic.organizationId,
              from: 'Syncrolum Social <alerts@syncrolum.com>',
              to: [recipient],
              subject: `[Alerte] 1 pic détecté pour "${topic.title}" (${evalResult.deltaMentionsPercent > 0 ? '+' : ''}${evalResult.deltaMentionsPercent}%)`,
              html,
            });
            triggered++;
          } catch (err) {
            log.warn(`[AlertDispatcher] Failed to send alert email to ${recipient}`, {
              error: err instanceof Error ? err.message : String(err),
            });
          }
        }
      }

      // Met à jour la date de dernier déclenchement
      await prisma.socialListeningAlert.update({
        where: { id: alert.id },
        data: { lastTriggeredAt: new Date() },
      });
    }
  }

  return { processed, triggered };
}
