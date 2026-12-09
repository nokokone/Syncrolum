import nodemailer from 'nodemailer';
import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';
import { decryptSmtpSecret } from './smtp-crypto';
import { assertSafeSmtpHost } from './anti-ssrf';
import { injectEmailTrackingAndUnsubscribe } from './email-tracking';
import { checkWarmupQuota } from './warmup-guard';
import { dispatchEmailWebhookEvent } from './webhook-dispatcher';
import { incrementUsage } from '@/lib/server/usage';
import type { SendTransactionalEmailInput, SendTransactionalEmailResult } from './email-engine';

export async function smartSendEmailWithFailover(
  input: SendTransactionalEmailInput,
): Promise<SendTransactionalEmailResult> {
  const startTime = Date.now();
  const { organizationId, contactId, subject, trackOpens = true, trackClicks = true } = input;
  const toList = Array.isArray(input.to) ? input.to : [input.to];
  const primaryRecipient = (toList[0] || '').trim().toLowerCase();

  // 1. Contrôle de la liste d'exclusion (EmailSuppression)
  const isSuppressed = await prisma.emailSuppression.findUnique({
    where: {
      organizationId_email: {
        organizationId,
        email: primaryRecipient,
      },
    },
  });

  if (isSuppressed) {
    const errorMsg = `Destinataire exclu (Raison : ${isSuppressed.reason})`;
    log.warn('[SmartFailoverRouter] Envoi ignoré (SuppressionList)', {
      organizationId,
      email: primaryRecipient,
      reason: isSuppressed.reason,
    });

    const suppressedLog = await prisma.emailLog.create({
      data: {
        organizationId,
        contactId: contactId ?? null,
        fromEmail: input.from || 'Syncrolum <noreply@syncrolum.com>',
        toEmail: primaryRecipient,
        subject,
        htmlSnapshot: input.html || input.text || '',
        status: 'SUPPRESSED',
        providerUsed: 'BYO_SMTP',
        errorMessage: errorMsg,
      },
    });

    return {
      id: suppressedLog.id,
      from: input.from || 'Syncrolum <noreply@syncrolum.com>',
      to: toList,
      status: 'SUPPRESSED',
      provider: 'BYO_SMTP',
      latencyMs: Date.now() - startTime,
      errorMessage: errorMsg,
      createdAt: suppressedLog.createdAt.toISOString(),
    };
  }

  // 2. Contrôle du palier de Warm-up
  const warmupCheck = await checkWarmupQuota(organizationId, input.from);
  if (!warmupCheck.allowed) {
    const errorMsg = warmupCheck.message || 'Quota journalier Warm-up atteint';
    const failedLog = await prisma.emailLog.create({
      data: {
        organizationId,
        contactId: contactId ?? null,
        fromEmail: input.from || 'Syncrolum <noreply@syncrolum.com>',
        toEmail: primaryRecipient,
        subject,
        htmlSnapshot: input.html || input.text || '',
        status: 'FAILED',
        providerUsed: 'BYO_SMTP',
        errorMessage: errorMsg,
      },
    });

    return {
      id: failedLog.id,
      from: input.from || 'Syncrolum <noreply@syncrolum.com>',
      to: toList,
      status: 'FAILED',
      provider: 'BYO_SMTP',
      latencyMs: Date.now() - startTime,
      errorMessage: errorMsg,
      createdAt: failedLog.createdAt.toISOString(),
    };
  }

  // 3. Récupération des relais SMTP actifs triés par priorité croissante (1, 2, 3...)
  const smtpConfigs = await prisma.emailSmtpConfig.findMany({
    where: { organizationId },
    orderBy: { priority: 'asc' },
  });

  // Création du log initial pour le tracking ID
  const initialLog = await prisma.emailLog.create({
    data: {
      organizationId,
      contactId: contactId ?? null,
      fromEmail: input.from || 'Syncrolum <noreply@syncrolum.com>',
      toEmail: primaryRecipient,
      subject,
      htmlSnapshot: input.html || input.text || '',
      status: 'QUEUED',
      providerUsed: 'BYO_SMTP',
    },
  });

  const finalHtml = input.html
    ? injectEmailTrackingAndUnsubscribe({
        html: input.html,
        logId: initialLog.id,
        organizationId,
        recipientEmail: primaryRecipient,
        trackOpens,
        trackClicks,
      }).html
    : undefined;

  let lastError: string | undefined;

  // 4. Tentative séquentielle sur chaque relais avec bascule automatique (Failover)
  for (const config of smtpConfigs) {
    try {
      await assertSafeSmtpHost(config.host);
      const clearPassword = decryptSmtpSecret(config.encryptedPass);

      const transporter = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: {
          user: config.username,
          pass: clearPassword,
        },
        connectionTimeout: 8000,
        socketTimeout: 8000,
      });

      const effectiveFrom = input.from || `"${config.fromName}" <${config.fromEmail}>`;

      const sendRes = (await transporter.sendMail({
        from: effectiveFrom,
        to: toList,
        subject,
        html: finalHtml,
        text: input.text,
        replyTo: input.replyTo,
      })) as nodemailer.SentMessageInfo;

      const latencyMs = Date.now() - startTime;

      // Succès sur ce relais
      await prisma.emailLog.update({
        where: { id: initialLog.id },
        data: {
          status: 'SENT',
          providerUsed: 'BYO_SMTP',
          providerMessageId: sendRes.messageId || undefined,
          latencyMs,
        },
      });

      // Déclenchement du webhook DELIVERED
      void dispatchEmailWebhookEvent(organizationId, 'DELIVERED', {
        emailId: initialLog.id,
        recipientEmail: primaryRecipient,
        subject,
      });

      // V5.5 §F-C1 — fire-and-forget: count one per recipient, swallows errors.
      void incrementUsage(organizationId, 'email', toList.length);

      return {
        id: initialLog.id,
        from: effectiveFrom,
        to: toList,
        status: 'SENT',
        provider: 'BYO_SMTP',
        providerMessageId: sendRes.messageId || undefined,
        latencyMs,
        createdAt: initialLog.createdAt.toISOString(),
      };
    } catch (relayErr) {
      lastError = relayErr instanceof Error ? relayErr.message : String(relayErr);
      log.warn('[SmartFailoverRouter] Échec relais SMTP, bascule vers le suivant...', {
        organizationId,
        relayId: config.id,
        host: config.host,
        priority: config.priority,
        error: lastError,
      });
    }
  }

  // 5. Si aucun relais custom n'a fonctionné, tentative de fallback plateforme (ex. Resend / Platform SMTP)
  if (process.env.RESEND_API_KEY) {
    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: input.from || 'Syncrolum <noreply@syncrolum.com>',
          to: toList,
          subject,
          html: finalHtml,
          text: input.text,
        }),
      });

      if (resendRes.ok) {
        const data = (await resendRes.json()) as { id: string };
        const latencyMs = Date.now() - startTime;

        await prisma.emailLog.update({
          where: { id: initialLog.id },
          data: {
            status: 'SENT',
            providerUsed: 'RESEND',
            providerMessageId: data.id,
            latencyMs,
          },
        });

        void dispatchEmailWebhookEvent(organizationId, 'DELIVERED', {
          emailId: initialLog.id,
          recipientEmail: primaryRecipient,
          subject,
        });

        // V5.5 §F-C1 — fire-and-forget: count one per recipient.
        void incrementUsage(organizationId, 'email', toList.length);

        return {
          id: initialLog.id,
          from: input.from || 'Syncrolum <noreply@syncrolum.com>',
          to: toList,
          status: 'SENT',
          provider: 'RESEND',
          providerMessageId: data.id,
          latencyMs,
          createdAt: initialLog.createdAt.toISOString(),
        };
      }
    } catch (fallbackErr) {
      lastError = fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr);
    }
  }

  // Si tout a échoué
  const totalLatencyMs = Date.now() - startTime;
  await prisma.emailLog.update({
    where: { id: initialLog.id },
    data: {
      status: 'FAILED',
      errorMessage: lastError || 'Tous les relais SMTP ont échoué',
      latencyMs: totalLatencyMs,
    },
  });

  void dispatchEmailWebhookEvent(organizationId, 'FAILED', {
    emailId: initialLog.id,
    recipientEmail: primaryRecipient,
    subject,
    ...(lastError ? { errorMessage: lastError } : {}),
  });

  return {
    id: initialLog.id,
    from: input.from || 'Syncrolum <noreply@syncrolum.com>',
    to: toList,
    status: 'FAILED',
    provider: 'BYO_SMTP',
    latencyMs: totalLatencyMs,
    errorMessage: lastError || 'Tous les relais SMTP ont échoué',
    createdAt: initialLog.createdAt.toISOString(),
  };
}
