import nodemailer from 'nodemailer';
import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';
import { decryptSmtpSecret } from './smtp-crypto';
import { assertSafeSmtpHost } from './anti-ssrf';
import { injectEmailTrackingAndUnsubscribe } from './email-tracking';
import { checkAndDebitWallet } from '@/lib/syncrolum/billing/wallet';

export interface EmailAttachment {
  filename: string;
  content?: string | undefined;
  path?: string | undefined;
  contentType?: string | undefined;
}

export interface SendTransactionalEmailInput {
  organizationId: string;
  contactId?: string | undefined;
  from?: string | undefined;
  to: string | string[];
  subject: string;
  html?: string | undefined;
  text?: string | undefined;
  replyTo?: string | undefined;
  attachments?: EmailAttachment[] | undefined;
  trackOpens?: boolean | undefined;
  trackClicks?: boolean | undefined;
}

export interface SendTransactionalEmailResult {
  id: string; // EmailLog id
  from: string;
  to: string[];
  status: 'SENT' | 'FAILED' | 'QUEUED' | 'SUPPRESSED';
  provider: 'BYO_SMTP' | 'PLATFORM_SMTP' | 'RESEND';
  providerMessageId?: string | undefined;
  latencyMs: number;
  errorMessage?: string | undefined;
  createdAt: string;
}

/**
 * Moteur universel d'envoi d'emails transactionnels (BYO SMTP + Relais Plateforme + Tracking)
 */
export async function sendTransactionalEmail(
  input: SendTransactionalEmailInput,
): Promise<SendTransactionalEmailResult> {
  const startTime = Date.now();
  const { organizationId, contactId, subject, trackOpens = true, trackClicks = true } = input;
  const toList = Array.isArray(input.to) ? input.to : [input.to];
  const primaryRecipient = (toList[0] || '').trim().toLowerCase();

  // 1. Vérification dans la liste d'exclusion (EmailSuppression)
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
    log.warn('[Email Engine] Envoi annulé (SuppressionList)', {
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
        latencyMs: Date.now() - startTime,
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

  // 2. Recherche de la configuration SMTP personnalisée du sous-compte
  const smtpConfig = await prisma.emailSmtpConfig.findFirst({
    where: { organizationId },
    orderBy: { priority: 'asc' },
  });

  const fromAddress =
    input.from ||
    (smtpConfig
      ? `"${smtpConfig.fromName}" <${smtpConfig.fromEmail}>`
      : 'Syncrolum <noreply@syncrolum.com>');

  const isByoSmtp = !!smtpConfig && smtpConfig.isVerified;
  const providerUsed: 'BYO_SMTP' | 'PLATFORM_SMTP' | 'RESEND' = isByoSmtp
    ? 'BYO_SMTP'
    : (smtpConfig?.providerLabel as 'PLATFORM_SMTP') || 'PLATFORM_SMTP';

  // 3. Création initiale du log pour obtenir le logId
  const logRow = await prisma.emailLog.create({
    data: {
      organizationId,
      contactId: contactId ?? null,
      fromEmail: fromAddress,
      toEmail: primaryRecipient,
      subject,
      htmlSnapshot: input.html || input.text || '',
      status: 'QUEUED',
      providerUsed,
      openCount: 0,
      clickCount: 0,
      latencyMs: 0,
    },
  });

  // 4. Préparation du HTML avec tracking et désabonnement
  let finalHtml = input.html;
  let unsubscribeHeaderUrl: string | null = null;

  if (finalHtml) {
    const trackingRes = injectEmailTrackingAndUnsubscribe({
      html: finalHtml,
      logId: logRow.id,
      organizationId,
      recipientEmail: primaryRecipient,
      trackOpens,
      trackClicks,
    });
    finalHtml = trackingRes.html;
    unsubscribeHeaderUrl = trackingRes.unsubscribeUrl;
  }

  // 5. Facturation Wallet si relais plateforme
  if (!isByoSmtp) {
    const debitResult = await checkAndDebitWallet({
      organizationId,
      serviceCategory: 'EMAIL',
      amountCents: 3, // 3 XOF par email plateforme
      description: `Envoi email plateforme vers ${primaryRecipient}`,
      metadata: { recipient: primaryRecipient, subject },
    }).catch((walletErr) => {
      log.warn('[Email Engine] Débit Wallet impossible', { organizationId, err: walletErr });
      return null;
    });

    if (debitResult && !debitResult.success) {
      const errorMsg = 'Solde insuffisant pour expédier via le relais plateforme Syncrolum.';
      await prisma.emailLog.update({
        where: { id: logRow.id },
        data: { status: 'FAILED', errorMessage: errorMsg },
      });
      return {
        id: logRow.id,
        from: fromAddress,
        to: toList,
        status: 'FAILED',
        provider: providerUsed,
        latencyMs: Date.now() - startTime,
        errorMessage: errorMsg,
        createdAt: logRow.createdAt.toISOString(),
      };
    }
  }

  // 6. Construction et exécution du transport Nodemailer
  try {
    let transporter: nodemailer.Transporter;

    if (isByoSmtp && smtpConfig) {
      // Validation stricte anti-SSRF sur l'hôte client
      await assertSafeSmtpHost(smtpConfig.host);

      const decryptedPassword = decryptSmtpSecret(smtpConfig.encryptedPass);
      transporter = nodemailer.createTransport({
        host: smtpConfig.host,
        port: smtpConfig.port,
        secure: smtpConfig.secure,
        auth: {
          user: smtpConfig.username,
          pass: decryptedPassword,
        },
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 10000,
      });
    } else if (process.env.SMTP_HOST) {
      // Configuration SMTP plateforme
      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        secure: process.env.SMTP_PORT === '465',
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' }
          : undefined,
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 10000,
      });
    } else {
      // Mode simulation (jsonTransport en dev / local test)
      transporter = nodemailer.createTransport({
        jsonTransport: true,
      });
    }

    const headers: Record<string, string> = {};
    if (unsubscribeHeaderUrl) {
      headers['List-Unsubscribe'] = `<${unsubscribeHeaderUrl}>`;
      headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
    }

    const info = await transporter.sendMail({
      from: fromAddress,
      to: toList,
      subject,
      text: input.text,
      html: finalHtml,
      replyTo: input.replyTo,
      attachments: input.attachments,
      headers,
    });

    const latencyMs = Date.now() - startTime;

    // Mise à jour finale du log
    await prisma.emailLog.update({
      where: { id: logRow.id },
      data: {
        status: 'SENT',
        providerMessageId: info.messageId,
        latencyMs,
      },
    });

    log.info('[Email Engine] Email expédié', {
      logId: logRow.id,
      recipient: primaryRecipient,
      providerUsed,
      latencyMs,
    });

    return {
      id: logRow.id,
      from: fromAddress,
      to: toList,
      status: 'SENT',
      provider: providerUsed,
      providerMessageId: info.messageId,
      latencyMs,
      createdAt: logRow.createdAt.toISOString(),
    };
  } catch (err: unknown) {
    const latencyMs = Date.now() - startTime;
    const errorMsg = err instanceof Error ? err.message : String(err);

    await prisma.emailLog.update({
      where: { id: logRow.id },
      data: {
        status: 'FAILED',
        errorMessage: errorMsg,
        latencyMs,
      },
    });

    log.error('[Email Engine] Échec envoi email', {
      logId: logRow.id,
      recipient: primaryRecipient,
      error: errorMsg,
      latencyMs,
    });

    return {
      id: logRow.id,
      from: fromAddress,
      to: toList,
      status: 'FAILED',
      provider: providerUsed,
      latencyMs,
      errorMessage: errorMsg,
      createdAt: logRow.createdAt.toISOString(),
    };
  }
}

// Alias de rétrocompatibilité pour les anciens imports
export const sendEmail = sendTransactionalEmail;
