import crypto from 'crypto';
import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';

export type EmailWebhookEventType =
  | 'DELIVERED'
  | 'OPENED'
  | 'CLICKED'
  | 'BOUNCED'
  | 'COMPLAINED'
  | 'FAILED'
  | 'UNSUBSCRIBED';

export interface EmailWebhookPayload {
  event: EmailWebhookEventType;
  timestamp: string;
  organizationId: string;
  emailId: string;
  recipientEmail: string;
  subject?: string;
  metadata?: Record<string, unknown>;
  errorMessage?: string;
}

/**
 * Signe un payload webhook avec HMAC-SHA256
 */
export function signWebhookPayload(payloadString: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payloadString).digest('hex');
}

/**
 * Diffuse un événement email vers tous les endpoints actifs de l'organisation abonnés à cet événement.
 */
export async function dispatchEmailWebhookEvent(
  organizationId: string,
  event: EmailWebhookEventType,
  data: Omit<EmailWebhookPayload, 'event' | 'timestamp' | 'organizationId'>,
): Promise<{ dispatchedCount: number; errorsCount: number }> {
  try {
    const endpoints = await prisma.emailWebhookEndpoint.findMany({
      where: {
        organizationId,
        isActive: true,
      },
    });

    if (endpoints.length === 0) {
      return { dispatchedCount: 0, errorsCount: 0 };
    }

    const payload: EmailWebhookPayload = {
      event,
      timestamp: new Date().toISOString(),
      organizationId,
      ...data,
    };

    const payloadString = JSON.stringify(payload);
    let dispatchedCount = 0;
    let errorsCount = 0;

    await Promise.allSettled(
      endpoints.map(async (endpoint) => {
        // Vérification si l'endpoint écoute cet événement
        const subscribedEvents = Array.isArray(endpoint.events)
          ? (endpoint.events as string[])
          : [];
        if (subscribedEvents.length > 0 && !subscribedEvents.includes(event)) {
          return;
        }

        const signature = signWebhookPayload(payloadString, endpoint.secretHash);

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        try {
          const res = await fetch(endpoint.url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'User-Agent': 'Syncrolum-Webhooks/2.0',
              'X-Syncrolum-Signature': signature,
              'X-Syncrolum-Event': event,
              'X-Syncrolum-Timestamp': payload.timestamp,
            },
            body: payloadString,
            signal: controller.signal,
          });

          if (!res.ok) {
            errorsCount++;
            log.warn('[Email Webhook] Échec de livraison (HTTP non 2xx)', {
              endpointId: endpoint.id,
              url: endpoint.url,
              status: res.status,
            });
          } else {
            dispatchedCount++;
          }
        } catch (err) {
          errorsCount++;
          log.warn('[Email Webhook] Erreur réseau ou timeout', {
            endpointId: endpoint.id,
            url: endpoint.url,
            error: err instanceof Error ? err.message : String(err),
          });
        } finally {
          clearTimeout(timeoutId);
        }
      }),
    );

    return { dispatchedCount, errorsCount };
  } catch (globalErr) {
    log.error('[Email Webhook] Erreur fatale lors de la diffusion', {
      error: globalErr instanceof Error ? globalErr.message : String(globalErr),
    });
    return { dispatchedCount: 0, errorsCount: 1 };
  }
}
