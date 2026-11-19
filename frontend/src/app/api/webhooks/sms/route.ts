export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// 1. DÉFENSE INFRASTRUCTURE : Autorise Vercel à maintenir le CPU 60 secondes au lieu de 15s
export const maxDuration = 60;

import { NextResponse, type NextRequest } from 'next/server';
import { waitUntil } from '@vercel/functions';
import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';
import { normalizeE164, detectCountry } from '@/lib/syncrolum/sms/country';
import { ConversationalAIAgent } from '@/lib/syncrolum/ai/agent-service';

/**
 * Inbound SMS Webhook handler (Twilio, Vonage, Orange SMS, generic providers).
 * Receives an incoming SMS, links it to an organization & contact, records
 * the message in SmsMessageLog (status: 'RECEIVED'), and triggers any
 * matching automations.
 */
export async function POST(req: NextRequest) {
  let from = '';
  let to = '';
  let body = '';
  let providerMessageId = '';

  const contentType = req.headers.get('content-type') || '';

  try {
    if (contentType.includes('application/x-www-form-urlencoded')) {
      const formData = await req.formData();
      from = (formData.get('From') as string) || (formData.get('from') as string) || '';
      to = (formData.get('To') as string) || (formData.get('to') as string) || '';
      body =
        (formData.get('Body') as string) ||
        (formData.get('body') as string) ||
        (formData.get('text') as string) ||
        '';
      providerMessageId =
        (formData.get('MessageSid') as string) || (formData.get('messageId') as string) || '';
    } else {
      const json = await req.json();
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
  // First match by configured phone number in SmsProviderConfig
  const matchedConfig = await prisma.smsProviderConfig.findFirst({
    where: { fromAddress: normalizedTo, isActive: true },
    select: { id: true, organizationId: true },
  });

  let organizationId = matchedConfig?.organizationId;

  // Fallback légitime : corrélation avec un SMS sortant récent vers ce destinataire
  if (!organizationId) {
    const recentOutbound = await prisma.smsMessageLog.findFirst({
      where: { toNumber: normalizedFrom },
      orderBy: { createdAt: 'desc' },
      select: { organizationId: true, providerConfigId: true },
    });
    if (recentOutbound) {
      organizationId = recentOutbound.organizationId;
    }
  }

  // 2. DÉFENSE MULTI-TENANT : Suppression stricte du fallback aveugle vers PRIMARY
  if (!organizationId) {
    console.error('[Security] SMS entrant rejeté : destinataire non rattaché à un sous-compte.', {
      from: normalizedFrom,
      toPhone: normalizedTo,
    });
    log.warn('[Security] SMS entrant orphelin rejeté (protection RGPD et étanchéité multi-tenant)', {
      from: normalizedFrom,
      to: normalizedTo,
    });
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
    ConversationalAIAgent.processInboundMessage(contact.id, organizationId, body, 'SMS').catch((err) => {
      log.error(`[Webhook] Échec du traitement IA en arrière-plan pour org ${organizationId}:`, {
        err: err instanceof Error ? err.message : String(err),
        contactId: contact.id,
      });
    }),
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
