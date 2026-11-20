/**
 * Outbox dispatcher — drains PENDING OutboxEvent rows and routes each to
 * the correct side-effect handler.
 *
 *   draining order: oldest scheduledAt first.
 *   on success: row.status = SENT, sentAt = now.
 *   on failure: row.attempts++, lastError = err.message; if attempts <
 *               maxAttempts the row is rescheduled (status PENDING +
 *               scheduledAt += backoff), else marked DEAD.
 *
 * The dispatcher is single-instance safe via a per-row claim:
 *   UPDATE OutboxEvent SET status = 'PROCESSING', attempts = attempts + 1
 *   WHERE id = $1 AND status = 'PENDING'
 *   RETURNING id;
 *
 * Two competing workers see at most one of them claim each row (the other's
 * UPDATE returns 0 rows). For multi-instance prod a Redis-leader-election
 * variant is recommended on top of this — single-instance is the v1 stance.
 *
 * Backoff: 30s, 2m, 10m, 30m, 1h. Max 5 attempts before DEAD.
 */
import type { PrismaClient } from '@prisma/client';
import { createNotification } from '../notifications/index';
import { paymentReceived } from '../notifications/templates';
import type { EmailQueue } from '../queues/email-queue';
import { createLogger } from '../logger';
import type { OutboxEvent } from './types';

const logger = createLogger();

const MAX_ATTEMPTS = 5;
const BACKOFF_MS: readonly number[] = [
  30_000, // 30s
  2 * 60_000, // 2 min
  10 * 60_000, // 10 min
  30 * 60_000, // 30 min
  60 * 60_000, // 1 h
];

export interface OutboxDispatcherDeps {
  prisma: PrismaClient;
  emailQueue?: EmailQueue;
}

/**
 * Process up to `batchSize` PENDING events whose scheduledAt has elapsed.
 * Returns count successfully processed (success or terminal failure).
 */
export async function drainOutbox(
  deps: OutboxDispatcherDeps,
  batchSize: number = 25,
): Promise<{ processed: number; succeeded: number; failed: number; dead: number }> {
  const now = new Date();
  const candidates = await deps.prisma.outboxEvent.findMany({
    where: { status: 'PENDING', scheduledAt: { lte: now } },
    orderBy: { scheduledAt: 'asc' },
    take: batchSize,
    select: { id: true },
  });

  let succeeded = 0;
  let failed = 0;
  let dead = 0;

  for (const candidate of candidates) {
    // Per-row atomic claim — guards against concurrent dispatchers.
    const claimed = await deps.prisma.outboxEvent.updateMany({
      where: { id: candidate.id, status: 'PENDING' },
      data: { status: 'PROCESSING', attempts: { increment: 1 } },
    });
    if (claimed.count === 0) continue; // another worker got it

    const row = await deps.prisma.outboxEvent.findUnique({
      where: { id: candidate.id },
    });
    if (!row) continue;

    const event: OutboxEvent = {
      kind: row.kind as OutboxEvent['kind'],
      payload: row.payload as OutboxEvent['payload'],
    } as OutboxEvent;

    try {
      await dispatchEvent(deps, event);
      await deps.prisma.outboxEvent.update({
        where: { id: row.id },
        data: { status: 'SENT', sentAt: new Date(), lastError: null },
      });
      succeeded++;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (row.attempts >= MAX_ATTEMPTS) {
        await deps.prisma.outboxEvent.update({
          where: { id: row.id },
          data: { status: 'DEAD', lastError: message },
        });
        dead++;
        logger.error('outbox: event DEAD', { id: row.id, kind: row.kind, lastError: message });
      } else {
        const idx = Math.min(row.attempts - 1, BACKOFF_MS.length - 1);
        const delay = BACKOFF_MS[Math.max(0, idx)] ?? BACKOFF_MS[BACKOFF_MS.length - 1]!;
        await deps.prisma.outboxEvent.update({
          where: { id: row.id },
          data: {
            status: 'PENDING',
            lastError: message,
            scheduledAt: new Date(Date.now() + delay),
          },
        });
        failed++;
        logger.warn('outbox: event failed (will retry)', {
          id: row.id,
          kind: row.kind,
          attempts: row.attempts,
          retryInMs: delay,
          lastError: message,
        });
      }
    }
  }

  return { processed: candidates.length, succeeded, failed, dead };
}

/** Route a single event to the correct handler. */
async function dispatchEvent(deps: OutboxDispatcherDeps, event: OutboxEvent): Promise<void> {
  switch (event.kind) {
    case 'notification.payment_received': {
      const { userId, orderId, amount, currency } = event.payload;
      await createNotification(deps.prisma, paymentReceived(userId, orderId, amount, currency));
      return;
    }
    case 'email.payment_confirmation': {
      if (!deps.emailQueue) {
        // No mailer configured — skip silently. This event will be retried;
        // for permanent skips, ops should mark it DEAD manually.
        throw new Error('email queue not configured');
      }
      const { to, orderId, amount, currency } = event.payload;
      await deps.emailQueue.enqueue({
        to,
        subject: 'Payment received',
        html: `<p>Your order <strong>${orderId}</strong> for ${amount} ${currency} is confirmed. Thank you!</p>`,
      });
      return;
    }
    case 'email.verification_code': {
      // Phase 1 — emitted by signup + resend-verification routes. Phase 5's
      // email-queue cron will render via verificationEmail() and call enqueue.
      // O1 audit fix — thread `expiresAt` so the rendered TTL matches the
      // route-side `AUTH_VERIFICATION_TTL_MIN` env (was hardcoded "15 min").
      const { verificationEmail } = await import('../auth/email-templates');
      const { to, code, expiresAt } = event.payload;
      const tpl = verificationEmail({ code, email: to, expiresAt });
      if (deps.emailQueue) {
        await deps.emailQueue.enqueue({ to, subject: tpl.subject, html: tpl.html, text: tpl.text });
      } else if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) {
        // Direct Resend fallback when Redis/EmailQueue is unavailable
        const { createMailer } = await import('../email');
        const mailer = createMailer({
          RESEND_API_KEY: process.env.RESEND_API_KEY,
          EMAIL_FROM: process.env.EMAIL_FROM,
        });
        await mailer.send({ to, subject: tpl.subject, html: tpl.html, text: tpl.text });
      } else {
        throw new Error('email queue not configured');
      }
      return;
    }
    case 'email.password_reset': {
      // Phase 1 — emitted by forgot-password route.
      // O1 audit fix — thread `expiresAt` (see email.verification_code above).
      const { resetPasswordEmail } = await import('../auth/email-templates');
      const { to, code, expiresAt } = event.payload;
      const tpl = resetPasswordEmail({ code, email: to, expiresAt });
      if (deps.emailQueue) {
        await deps.emailQueue.enqueue({ to, subject: tpl.subject, html: tpl.html, text: tpl.text });
      } else if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) {
        // Direct Resend fallback when Redis/EmailQueue is unavailable
        const { createMailer } = await import('../email');
        const mailer = createMailer({
          RESEND_API_KEY: process.env.RESEND_API_KEY,
          EMAIL_FROM: process.env.EMAIL_FROM,
        });
        await mailer.send({ to, subject: tpl.subject, html: tpl.html, text: tpl.text });
      } else {
        throw new Error('email queue not configured');
      }
      return;
    }
    case 'email.contact_lead': {
      // Syncrolum — public /api/contact form submission. The payload already
      // contains a ready-to-send HTML body; forward it as-is to the mail queue.
      if (!deps.emailQueue) throw new Error('email queue not configured');
      const { to, subject, html } = event.payload;
      await deps.emailQueue.enqueue({ to, subject, html });
      return;
    }
    case 'email.team_invitation': {
      // Syncrolum - team invite. We render the HTML inline (no shared template
      // module needed) to keep the dispatcher self-contained for this one.
      if (!deps.emailQueue) throw new Error('email queue not configured');
      const { to, organizationName, inviterName, acceptUrl, expiresAt } = event.payload;
      const subject = `Rejoignez ${organizationName} sur Syncrolum`;
      const expires = new Date(expiresAt).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
      const html = `<!doctype html><html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;color:#0f172a;">
<h1 style="font-size:22px;margin:0 0 16px;">Vous êtes invité(e) à rejoindre <span style="color:#0e7490;">${organizationName}</span></h1>
<p style="font-size:15px;line-height:1.6;color:#475569;">${inviterName} vous invite à rejoindre son espace Syncrolum. Cliquez ci-dessous pour accepter l'invitation.</p>
<p style="margin:32px 0;"><a href="${acceptUrl}" style="display:inline-block;background:#0891b2;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:600;">Accepter l'invitation</a></p>
<p style="font-size:13px;color:#64748b;">Cette invitation expire le ${expires}.</p>
<p style="font-size:12px;color:#94a3b8;margin-top:40px;border-top:1px solid #e2e8f0;padding-top:16px;">Si vous n'attendiez pas cette invitation, vous pouvez ignorer cet email.</p>
</body></html>`;
      await deps.emailQueue.enqueue({ to, subject, html });
      return;
    }
    case 'KNOWLEDGE_INGESTION_REQUESTED':
    case 'knowledge.ingestion_requested': {
      const { documentId, organizationId, title, rawText, sourceType, folderId, sourceUrl } =
        event.payload;
      try {
        let textToIngest = rawText;
        let finalTitle = title;

        // Ingestion multi-sources asynchrone (WEB ou YOUTUBE)
        if ((!textToIngest || textToIngest.trim().length === 0) && sourceUrl) {
          const { parseKnowledgeSource } = await import('@/lib/syncrolum/ai/parsers');
          const parseResult = await parseKnowledgeSource({
            sourceType: sourceType ?? 'WEB',
            url: sourceUrl,
          });

          if (parseResult.needsReview) {
            await deps.prisma.knowledgeDocument.update({
              where: { id: documentId },
              data: {
                status: 'NEEDS_REVIEW',
                errorMessage: parseResult.reviewReason ?? null,
              },
            });
            return;
          }

          textToIngest = parseResult.text;
          if (parseResult.title && (!finalTitle || finalTitle === sourceUrl)) {
            finalTitle = parseResult.title;
          }
        }

        const { KnowledgeIngestionService } = await import('@/lib/syncrolum/ai/rag-ingestion');
        await KnowledgeIngestionService.ingestDocument(organizationId, finalTitle, textToIngest, {
          type: sourceType ?? 'TXT',
          sourceType: sourceType ?? 'TXT',
          existingDocumentId: documentId,
          prismaClient: deps.prisma,
          ...(folderId ? { folderId } : {}),
        });
      } catch (err) {
        logger.error('outbox: knowledge ingestion failed', {
          documentId,
          organizationId,
          error: err instanceof Error ? err.message : String(err),
        });
        await deps.prisma.knowledgeDocument
          .update({
            where: { id: documentId },
            data: {
              status: 'FAILED',
              errorMessage: err instanceof Error ? err.message : String(err),
            },
          })
          .catch(() => {});
        throw err;
      }
      return;
    }
    default: {
      // Exhaustive check — TS will yell if we add a new variant and forget it.
      const _exhaustive: never = event;
      void _exhaustive;
      throw new Error(`outbox: unknown event kind`);
    }
  }
}

/**
 * Fast-path dispatcher: immediately executes a specific OutboxEvent by ID
 * so interactive auth emails (verification codes, password resets) are delivered
 * in real-time (~300ms) without waiting for asynchronous cron ticks.
 *
 * Honors atomic single-instance claim semantics (marks PROCESSING, increments attempts).
 */
export async function fastDispatchOutbox(
  deps: OutboxDispatcherDeps,
  eventId: string,
): Promise<boolean> {
  const claimed = await deps.prisma.outboxEvent
    .updateMany({
      where: { id: eventId, status: 'PENDING' },
      data: { status: 'PROCESSING', attempts: { increment: 1 } },
    })
    .catch(() => null);
  if (!claimed || claimed.count === 0) return false;

  const row = await deps.prisma.outboxEvent.findUnique({
    where: { id: eventId },
  });
  if (!row) return false;

  const event: OutboxEvent = {
    kind: row.kind as OutboxEvent['kind'],
    payload: row.payload as OutboxEvent['payload'],
  } as OutboxEvent;

  try {
    await dispatchEvent(deps, event);

    // If an EmailQueue was used, immediately drain the job just queued so the mail is sent NOW!
    if (deps.emailQueue) {
      await deps.emailQueue.drainOne().catch((err) => {
        logger.warn('fastDispatchOutbox: drainOne error, background worker will retry', {
          error: String(err),
        });
      });
    }

    await deps.prisma.outboxEvent.update({
      where: { id: row.id },
      data: { status: 'SENT', sentAt: new Date(), lastError: null },
    });
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.warn('fastDispatchOutbox: failed (cron will retry)', {
      id: row.id,
      kind: row.kind,
      error: message,
    });
    await deps.prisma.outboxEvent.update({
      where: { id: row.id },
      data: {
        status: 'PENDING',
        lastError: message,
      },
    });
    return false;
  }
}

/**
 * Instantly triggers delivery for an OutboxEvent (using singleton prisma + emailQueue).
 * Non-blocking / best-effort: failures are logged and retried by cron.
 */
export async function triggerOutboxImmediate(eventId: string): Promise<void> {
  try {
    const { prisma } = await import('../prisma');
    const { getEmailQueue } = await import('../queues/email-queue-singleton');
    const queue = getEmailQueue();
    await fastDispatchOutbox({ prisma, ...(queue ? { emailQueue: queue } : {}) }, eventId);
  } catch (err) {
    logger.warn('triggerOutboxImmediate: caught error', {
      eventId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
