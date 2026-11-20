import nodemailer from 'nodemailer';
import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';
import { decryptSmtpPassword } from './crypto';

export interface EmailAttachment {
  filename: string;
  content?: string | undefined;
  path?: string | undefined;
  contentType?: string | undefined;
}

export interface SendEmailInput {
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

export interface SendEmailResult {
  id: string; // EmailLog ID (équivalent Resend id)
  from: string;
  to: string[];
  status: 'SENT' | 'FAILED' | 'QUEUED';
  providerMessageId?: string | undefined;
  errorMessage?: string | undefined;
  createdAt: string;
}

function getBaseAppUrl(): string {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return 'http://localhost:3003';
}

/**
 * Injecte le pixel invisible de suivi d'ouverture (1x1 transparent) et réécrit les liens pour le clic.
 */
export function injectEmailTracking(
  html: string,
  logId: string,
  trackOpens = true,
  trackClicks = true,
): string {
  const baseUrl = getBaseAppUrl();
  let modifiedHtml = html;

  // 1. Réécriture des liens pour le tracking de clics
  if (trackClicks) {
    const linkRegex = /<a\s+(?:[^>]*?\s+)?href=(["'])(https?:\/\/[^"'>]+)\1/gi;
    modifiedHtml = modifiedHtml.replace(linkRegex, (match, quote, originalUrl) => {
      // Ignorer les liens de tracking existants
      if (originalUrl.includes('/api/public/email-track')) return match;
      const redirectUrl = `${baseUrl}/api/public/email-track/click/${logId}?url=${encodeURIComponent(originalUrl)}`;
      return match.replace(originalUrl, redirectUrl);
    });
  }

  // 2. Injection du pixel transparent d'ouverture
  if (trackOpens) {
    const pixelTag = `<img src="${baseUrl}/api/public/email-track/open/${logId}" width="1" height="1" style="display:none;width:1px;height:1px;border:none;" alt="" />`;
    if (modifiedHtml.includes('</body>')) {
      modifiedHtml = modifiedHtml.replace('</body>', `${pixelTag}</body>`);
    } else {
      modifiedHtml = `${modifiedHtml}${pixelTag}`;
    }
  }

  return modifiedHtml;
}

/**
 * Moteur d'envoi d'emails universel façon Resend (BYO SMTP / SES / QueenSMTP)
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const { organizationId, contactId, subject, trackOpens = true, trackClicks = true } = input;
  const toList = Array.isArray(input.to) ? input.to : [input.to];
  const primaryRecipient = toList[0] || '';

  // 1. Récupération de la configuration SMTP de l'organisation
  const smtpConfig = await prisma.emailSmtpConfig.findUnique({
    where: { organizationId },
  });

  const fromAddress =
    input.from ||
    (smtpConfig
      ? `"${smtpConfig.fromName}" <${smtpConfig.fromEmail}>`
      : 'Syncrolum <noreply@syncrolum.com>');
  const providerUsed = smtpConfig?.providerLabel || 'BYO_SMTP';

  // 2. Création immédiate du log d'audit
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
    },
  });

  // 3. Préparation du HTML avec tracking
  let finalHtml = input.html;
  if (finalHtml) {
    finalHtml = injectEmailTracking(finalHtml, logRow.id, trackOpens, trackClicks);
  }

  // 4. Construction du transporteur Nodemailer
  try {
    let transporter: nodemailer.Transporter;

    if (smtpConfig) {
      const decryptedPassword = decryptSmtpPassword(smtpConfig.encryptedPass);
      transporter = nodemailer.createTransport({
        host: smtpConfig.host,
        port: smtpConfig.port,
        secure: smtpConfig.secure,
        auth: {
          user: smtpConfig.username,
          pass: decryptedPassword,
        },
      });
    } else if (process.env.SMTP_HOST) {
      // Fallback variables d'environnement SMTP
      const host = process.env.SMTP_HOST;
      const port = parseInt(process.env.SMTP_PORT || '587', 10);
      const user = process.env.SMTP_USER || '';
      const pass = process.env.SMTP_PASS || '';

      transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: user ? { user, pass } : undefined,
      });
    } else {
      // En environnement de test/développement sans SMTP externe configuré :
      // Utilisation du transport JSON natif Nodemailer (simulation d'envoi immédiate)
      transporter = nodemailer.createTransport({
        jsonTransport: true,
      });
    }

    // 5. Exécution de l'envoi SMTP
    const info = await transporter.sendMail({
      from: fromAddress,
      to: toList,
      subject,
      text: input.text,
      html: finalHtml,
      replyTo: input.replyTo,
      attachments: input.attachments,
    });

    // 6. Mise à jour du log avec succès
    await prisma.emailLog.update({
      where: { id: logRow.id },
      data: {
        status: 'SENT',
        providerMessageId: info.messageId,
      },
    });

    log.info('[Email Engine] Email expédié avec succès', {
      logId: logRow.id,
      recipient: primaryRecipient,
      messageId: info.messageId,
      providerUsed,
    });

    return {
      id: logRow.id,
      from: fromAddress,
      to: toList,
      status: 'SENT',
      providerMessageId: info.messageId,
      createdAt: logRow.createdAt.toISOString(),
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    log.error('[Email Engine] Échec expédition SMTP', {
      logId: logRow.id,
      recipient: primaryRecipient,
      error: errorMsg,
    });

    await prisma.emailLog.update({
      where: { id: logRow.id },
      data: {
        status: 'FAILED',
        errorMessage: errorMsg,
      },
    });

    return {
      id: logRow.id,
      from: fromAddress,
      to: toList,
      status: 'FAILED',
      errorMessage: errorMsg,
      createdAt: logRow.createdAt.toISOString(),
    };
  }
}
