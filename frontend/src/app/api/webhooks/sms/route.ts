export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// 1. DÉFENSE INFRASTRUCTURE : Autorise Vercel à maintenir le CPU 60 secondes au lieu de 15s
export const maxDuration = 60;

import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { waitUntil } from '@vercel/functions';
import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';
import { captureRouteError } from '@/lib/server/sentry';
import { normalizeE164, detectCountry } from '@/lib/syncrolum/sms/country';
import { ConversationalAIAgent } from '@/lib/syncrolum/ai/agent-service';

const SIGNATURE_HEADER = process.env.SMS_WEBHOOK_SIG_HEADER || 'x-webhook-signature';

/**
 * Verify the HMAC-SHA256 signature of an inbound SMS webhook against the
 * raw request body. Expected format: `sha256=<hex>` in the configured
 * header (default `x-webhook-signature`).
 *
 * Fail-closed in production (fix E-05, voir .planning/AUDIT_SECURITE.md) :
 * - En production (NODE_ENV === 'production'), si `SMS_WEBHOOK_SECRET`
 *   n'est pas configuré, le webhook refuse toute requête (401
 *   WEBHOOK_SECRET_NOT_CONFIGURED). Un attaquant pouvait sinon poster
 *   des SMS arbitraires et déclencher l'IA conversationnelle (coût +
 *   abus RGPD).
 * - Hors production, un mode permissif explicite reste disponible via
 *   `SMS_WEBHOOK_PERMISSIVE=1` pour les tests locaux et les providers
 *   non encore configurés en dev. Sinon le webhook refuse également.
 */
function verifySmsSignature(
  rawBody: Buffer,
  signatureHeader: string | null,
): { ok: true } | { ok: false; reason: string } {
  const secret = process.env.SMS_WEBHOOK_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      log.warn('SMS webhook refused: SMS_WEBHOOK_SECRET missing in production', {
        route: '/api/webhooks/sms',
      });
      return { ok: false, reason: 'WEBHOOK_SECRET_NOT_CONFIGURED' };
    }
    if (process.env.SMS_WEBHOOK_PERMISSIVE === '1') {
      log.warn('SMS webhook permissive mode (dev only — SMS_WEBHOOK_PERMISSIVE=1)', {
        route: '/api/webhooks/sms',
      });
      return { ok: true };
    }
    log.warn('SMS webhook refused: SMS_WEBHOOK_SECRET missing (and not explicitly permissive)', {
      route: '/api/webhooks/sms',
    });
    return { ok: false, reason: 'WEBHOOK_SECRET_NOT_CONFIGURED' };
  }

  if (!signatureHeader) {
    return { ok: false, reason: 'MISSING_SIGNATURE' };
  }

  // Accept `sha256=<hex>` or bare hex.
  const provided = signatureHeader.startsWith('sha256=')
    ? signatureHeader.slice('sha256='.length)
    : signatureHeader;

  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  if (provided.length !== expected.length) {
    return { ok: false, reason: 'INVALID_SIGNATURE' };
  }
  try {
    const a = Buffer.from(provided, 'hex');
    const b = Buffer.from(expected, 'hex');
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return { ok: false, reason: 'INVALID_SIGNATURE' };
    }
  } catch {
    return { ok: false, reason: 'INVALID_SIGNATURE' };
  }
  return { ok: true };
}

/**
 * Inbound SMS Webhook handler (Twilio, Vonage, Orange SMS, generic providers).
 * Receives an incoming SMS, links it to an organization & contact, records
 * the message in SmsMessageLog (status: 'RECEIVED'), and triggers any
 * matching automations.
 *
 * Signature verification runs BEFORE parsing to preserve byte-identical
 * HMAC input.
 */
export async function POST(req: NextRequest) {
  // 1. Read the raw body ONCE for HMAC + parsing.
  let rawBody: Buffer;
  try {
    const ab = await req.arrayBuffer();
    rawBody = Buffer.from(ab);
  } catch (err) {
    log.error('Failed to read inbound SMS webhook raw body', { error: String(err) });
    return NextResponse.json({ error: 'INVALID_PAYLOAD' }, { status: 400 });
  }

  // 2. HMAC verification (permissive when SMS_WEBHOOK_SECRET is absent).
  const sigCheck = verifySmsSignature(rawBody, req.headers.get(SIGNATURE_HEADER));
  if (!sigCheck.ok) {
    log.warn('SMS webhook signature rejected', {
      reason: sigCheck.reason,
      route: '/api/webhooks/sms',
    });
    return NextResponse.json({ error: sigCheck.reason }, { status: 401 });
  }

  // 3. Parse the body (same raw bytes already hashed).
  let from = '';
  let to = '';
  let body = '';
  let providerMessageId = '';

  const contentType = req.headers.get('content-type') || '';
  const rawText = rawBody.toString('utf8');

  try {
    if (contentType.includes('application/x-www-form-urlencoded')) {
      const params = new URLSearchParams(rawText);
      from = params.get('From') || params.get('from') || '';
      to = params.get('To') || params.get('to') || '';
      body = params.get('Body') || params.get('body') || params.get('text') || '';
      providerMessageId = params.get('MessageSid') || params.get('messageId') || '';
    } else {
      const json = JSON.parse(rawText);
      from = json.From || json.from || json.sender || '';
      to = json.To || json.to || json.recipient || '';
      body = json.Body || json.body || json.text || json.message || '';
      providerMessageId = json.MessageSid || json.messageId || json.id || '';
    }
  } catch (err) {
    log.error('Failed to parse inbound SMS webhook payload', { error: String(err) });
    return NextResponse.json({ error: 'INVALID_PAYLOAD' }, { status: 400 });
  }

  const normalizedFrom = normalizeE164(from) || from;
  const normalizedTo = normalizeE164(to) || to;

  if (!normalizedFrom || !body) {
    return NextResponse.json({ error: 'MISSING_FROM_OR_BODY' }, { status: 400 });
  }

  // 1. Resolve Organization:
  // Match by configured phone number in SmsProviderConfig. Isolation : si le
  // même numéro est configuré par plusieurs organisations, on ne devine pas
  // (findFirst sans ordre renvoyait n'importe laquelle) : le SMS est rejeté.
  const matchedConfigs = await prisma.smsProviderConfig.findMany({
    where: { fromAddress: normalizedTo, isActive: true },
    select: { id: true, organizationId: true },
    take: 10,
  });
  const configOrgIds = [...new Set(matchedConfigs.map((c) => c.organizationId))];
  if (configOrgIds.length > 1) {
    log.error(
      '[Security] SMS entrant rejeté : numéro destinataire partagé par plusieurs organisations.',
      {
        toPhone: normalizedTo,
        organizations: configOrgIds.length,
      },
    );
    return NextResponse.json({ error: 'AMBIGUOUS_TENANT_SMS' }, { status: 422 });
  }

  const matchedConfig = matchedConfigs[0];
  let organizationId = configOrgIds[0];

  // Repli : corrélation avec un SMS sortant récent envoyé DEPUIS ce numéro vers
  // cet expéditeur. Sans filtre sur le numéro d'envoi, la réponse pouvait être
  // rangée chez n'importe quelle organisation ayant écrit à cette personne.
  if (!organizationId) {
    const recentOutbound = await prisma.smsMessageLog.findMany({
      where: { toNumber: normalizedFrom, fromNumber: normalizedTo },
      orderBy: { createdAt: 'desc' },
      select: { organizationId: true },
      take: 10,
    });
    const outboundOrgIds = [...new Set(recentOutbound.map((m) => m.organizationId))];
    if (outboundOrgIds.length === 1) {
      organizationId = outboundOrgIds[0];
    } else if (outboundOrgIds.length > 1) {
      log.error('[Security] SMS entrant rejeté : plusieurs organisations possibles.', {
        toPhone: normalizedTo,
        organizations: outboundOrgIds.length,
      });
      return NextResponse.json({ error: 'AMBIGUOUS_TENANT_SMS' }, { status: 422 });
    }
  }

  // 2. DÉFENSE MULTI-TENANT : Suppression stricte du fallback aveugle vers PRIMARY
  if (!organizationId) {
    log.error('[Security] SMS entrant rejeté : destinataire non rattaché à un sous-compte.', {
      from: normalizedFrom,
      toPhone: normalizedTo,
    });
    log.warn(
      '[Security] SMS entrant orphelin rejeté (protection RGPD et étanchéité multi-tenant)',
      {
        from: normalizedFrom,
        to: normalizedTo,
      },
    );
    return NextResponse.json({ error: 'UNRESOLVED_TENANT_ORPHAN_SMS' }, { status: 422 });
  }

  // 3. Link or create Contact in this Organization
  let contact = await prisma.contact.findFirst({
    where: {
      organizationId,
      phone: { contains: normalizedFrom.slice(-8) },
    },
  });

  if (!contact) {
    contact = await prisma.contact.create({
      data: {
        organizationId,
        phone: normalizedFrom,
        firstName: 'Contact SMS',
        lastName: normalizedFrom.slice(-4),
        stage: 'LEAD',
        source: 'inbound_sms',
      },
    });
  }

  // 4. Record in SmsMessageLog with status 'RECEIVED'
  const logRow = await prisma.smsMessageLog.create({
    data: {
      organizationId,
      providerConfigId: matchedConfig?.id ?? null,
      fromNumber: normalizedFrom,
      toNumber: normalizedTo,
      country: detectCountry(normalizedFrom),
      body,
      status: 'RECEIVED',
      providerMessageId: providerMessageId || null,
    },
  });

  log.info('Inbound SMS logged successfully', {
    logId: logRow.id,
    contactId: contact.id,
    from: normalizedFrom,
  });

  // 5. INVOCATION ASYNCHRONE DE L'IA (Le Cœur du Réacteur)
  // waitUntil permet à Vercel / Next.js de maintenir la fonction en vie jusqu'à 60 secondes après
  // avoir renvoyé la réponse HTTP pour que DeepSeek/Gemini réfléchisse et facture sans bloquer
  // la passerelle télécom ni risquer un freeze serverless
  waitUntil(
    ConversationalAIAgent.processInboundMessage(contact.id, organizationId, body, 'SMS').catch(
      (err) => {
        log.error(`[Webhook] Échec du traitement IA en arrière-plan pour org ${organizationId}:`, {
          err: err instanceof Error ? err.message : String(err),
          contactId: contact.id,
        });
        captureRouteError(err, {
          route: 'POST /api/webhooks/sms (background AI)',
          provider: 'sms',
          organizationId,
          contactId: contact.id,
        });
      },
    ),
  );

  // TwiML response for Twilio compatibility, or standard JSON
  if (contentType.includes('application/x-www-form-urlencoded')) {
    return new Response('<?xml version="1.0" encoding="UTF-8"?><Response></Response>', {
      status: 200,
      headers: { 'Content-Type': 'text/xml' },
    });
  }

  return NextResponse.json({ ok: true, logId: logRow.id, contactId: contact.id });
}
