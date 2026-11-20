import { prisma } from '@/lib/server/prisma';
import { sendSmsForOrg, type DispatchResult } from '@/lib/syncrolum/sms/dispatcher';
import { dispatchSmartMessage } from '@/lib/syncrolum/messaging/smart-router';
import { log } from '@/lib/server/observability/log';

export interface SendOmnichannelMessageInput {
  organizationId: string;
  contactId?: string;
  to?: string;
  channel: 'SMS' | 'WHATSAPP' | 'EMAIL' | 'AUTO';
  body: string;
  isAiGenerated?: boolean;
}

export type OmnichannelDispatchResult =
  | {
      ok: true;
      channel: 'SMS' | 'WHATSAPP' | 'EMAIL' | 'AUTO';
      dispatchResult: DispatchResult | { logId: string };
    }
  | {
      ok: false;
      channel: 'SMS' | 'WHATSAPP' | 'EMAIL' | 'AUTO';
      reason: string;
      error?: string | undefined;
    };

/**
 * Dispatcher omnicanal unifié pour l'ensemble des communications Syncrolum / Rezoflow.
 * Route les messages vers le bon sous-système (SMS, WhatsApp, Email) avec facturation prépayée
 * transparente et journalisation de l'historique conversationnel.
 */
export async function sendOmnichannelMessage(
  input: SendOmnichannelMessageInput,
): Promise<OmnichannelDispatchResult> {
  const { organizationId, contactId, channel, body, isAiGenerated } = input;
  let destination = input.to;

  // Si contactId est fourni, récupérer les coordonnées du contact
  if (!destination && contactId) {
    const contact = await prisma.contact.findUnique({
      where: { id: contactId },
      select: { phone: true, email: true, firstName: true, lastName: true },
    });
    if (!contact) {
      log.warn('sendOmnichannelMessage: Contact introuvable', { contactId, organizationId });
      return {
        ok: false,
        channel,
        reason: 'CONTACT_NOT_FOUND',
        error: `Contact ${contactId} introuvable.`,
      };
    }
    destination = channel === 'EMAIL' ? (contact.email ?? undefined) : (contact.phone ?? undefined);
  }

  if (!destination) {
    return {
      ok: false,
      channel,
      reason: 'MISSING_DESTINATION',
      error: `Aucune destination (${channel === 'EMAIL' ? 'email' : 'téléphone'}) trouvée pour le contact.`,
    };
  }

  if (channel === 'AUTO') {
    const smartResult = await dispatchSmartMessage({
      organizationId,
      contactId,
      recipientPhone: destination,
      requestedChannel: 'AUTO',
      body,
    });

    if (smartResult.ok) {
      log.info('sendOmnichannelMessage: Message Smart Router délivré', {
        organizationId,
        contactId,
        resolvedChannel: smartResult.resolvedChannel,
        providerUsed: smartResult.providerUsed,
        logId: smartResult.logId,
      });
      return { ok: true, channel: 'AUTO', dispatchResult: { logId: smartResult.logId } };
    }

    return {
      ok: false,
      channel: 'AUTO',
      reason: smartResult.reason,
      error: smartResult.error,
    };
  }

  if (channel === 'SMS' || channel === 'WHATSAPP') {
    // Les SMS et messages directs mobiles sont traités par sendSmsForOrg
    // avec bascule multi-opérateur (Twilio, Orange, AfricasTalking, Infobip) et débit prépayé x3
    const result = await sendSmsForOrg({
      organizationId,
      to: destination,
      body,
    });

    if (result.ok) {
      log.info('sendOmnichannelMessage: Message envoyé avec succès', {
        organizationId,
        contactId,
        channel,
        isAiGenerated: !!isAiGenerated,
        logId: result.logId,
      });
      return { ok: true, channel, dispatchResult: result };
    }

    return {
      ok: false,
      channel,
      reason: result.reason,
      error: result.error,
    };
  }

  return {
    ok: false,
    channel,
    reason: 'UNSUPPORTED_CHANNEL',
    error: `Canal ${channel} non supporté actuellement.`,
  };
}
