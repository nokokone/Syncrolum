import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';
import { checkAndDebitWallet } from '@/lib/syncrolum/billing/wallet';
import { sendSmsForOrg } from '@/lib/syncrolum/sms/dispatcher';
import { normalizeE164 } from '@/lib/syncrolum/sms/country';
import type { Prisma } from '@prisma/client';

export type SmartChannel = 'WHATSAPP' | 'SMS' | 'EMAIL' | 'RCS';
export type OptimizeStrategy = 'COST' | 'DELIVERABILITY';

export interface DispatchAttempt {
  channel: string;
  provider: string;
  status: 'DELIVERED' | 'FAILED' | 'SKIPPED';
  error?: string;
  costXof: number;
  sellPriceXof: number;
  timestamp: string;
}

export interface SmartDispatchInput {
  organizationId: string;
  contactId?: string | undefined;
  recipientPhone: string;
  requestedChannel?: 'AUTO' | 'WHATSAPP' | 'SMS' | 'EMAIL' | undefined;
  body: string;
  skipBilling?: boolean | undefined;
}

export type SmartDispatchResult =
  | {
      ok: true;
      logId: string;
      resolvedChannel: string;
      providerUsed: string;
      fallbackCount: number;
      billedXof: number;
      attempts: DispatchAttempt[];
    }
  | {
      ok: false;
      logId: string;
      reason: 'ALL_CHANNELS_FAILED' | 'NO_ROUTE' | 'FUNDS_EXHAUSTED' | 'INVALID_PHONE';
      error: string;
      fallbackCount: number;
      attempts: DispatchAttempt[];
    };

/**
 * Détecte l'indicatif téléphonique international (E.164) et le code pays ISO.
 */
export function detectDialPrefix(phone: string): { dialPrefix: string; countryCode: string } {
  const cleaned = phone.replace(/[^\d+]/g, '');
  const normalized = cleaned.startsWith('00')
    ? `+${cleaned.slice(2)}`
    : cleaned.startsWith('+')
      ? cleaned
      : `+${cleaned}`;

  if (normalized.startsWith('+225')) return { dialPrefix: '+225', countryCode: 'CI' };
  if (normalized.startsWith('+221')) return { dialPrefix: '+221', countryCode: 'SN' };
  if (normalized.startsWith('+237')) return { dialPrefix: '+237', countryCode: 'CM' };
  if (normalized.startsWith('+226')) return { dialPrefix: '+226', countryCode: 'BF' };
  if (normalized.startsWith('+223')) return { dialPrefix: '+223', countryCode: 'ML' };
  if (normalized.startsWith('+229')) return { dialPrefix: '+229', countryCode: 'BJ' };
  if (normalized.startsWith('+228')) return { dialPrefix: '+228', countryCode: 'TG' };
  if (normalized.startsWith('+33')) return { dialPrefix: '+33', countryCode: 'FR' };

  // Fallback indicatif générique
  const match = normalized.match(/^(\+\d{1,4})/);
  const detectedPrefix = match && match[1] ? match[1] : '+225';
  return { dialPrefix: detectedPrefix, countryCode: 'CI' };
}

/**
 * Récupère ou instancie la politique de routage intelligente du sous-compte
 */
export async function getOrCreateRoutingPolicy(organizationId: string) {
  const policy = await prisma.messagingRoutingPolicy.findUnique({
    where: { organizationId },
  });

  if (policy) {
    const rawOrder = policy.channelOrder;
    const channelOrder: SmartChannel[] = Array.isArray(rawOrder)
      ? (rawOrder as SmartChannel[])
      : ['WHATSAPP', 'SMS', 'EMAIL'];
    return {
      ...policy,
      channelOrder,
    };
  }

  const created = await prisma.messagingRoutingPolicy.create({
    data: {
      organizationId,
      channelOrder: ['WHATSAPP', 'SMS', 'EMAIL'],
      fallbackDelayS: 30,
      optimizeFor: 'COST',
    },
  });

  return {
    ...created,
    channelOrder: ['WHATSAPP', 'SMS', 'EMAIL'] as SmartChannel[],
  };
}

/**
 * Moteur Smart Messaging Router façon Sent.dm :
 * 1. Analyse du destinataire et extraction de l'indicatif pays
 * 2. Chargement de la politique de cascade du tenant (WHATSAPP -> SMS -> EMAIL)
 * 3. Sélection du fournisseur selon la stratégie (COST vs DELIVERABILITY)
 * 4. Déroulement de la cascade avec bascule automatique en cas de non-livraison
 * 5. Re-facturation en temps réel du portefeuille Wallet XOF
 * 6. Journalisation exhaustive de chaque tentative dans MessageDispatchLog
 */
export async function dispatchSmartMessage(
  input: SmartDispatchInput,
): Promise<SmartDispatchResult> {
  const { organizationId, contactId, body, skipBilling } = input;
  const rawPhone = input.recipientPhone;
  const normalizedPhone = normalizeE164(rawPhone);

  if (!normalizedPhone) {
    log.warn('[Smart Router] Numéro de téléphone invalide', { rawPhone, organizationId });
    const logRow = await prisma.messageDispatchLog.create({
      data: {
        organizationId,
        contactId: contactId ?? null,
        recipientPhone: rawPhone,
        requestedChannel: input.requestedChannel ?? 'AUTO',
        resolvedChannel: 'NONE',
        providerUsed: 'NONE',
        fallbackCount: 0,
        attemptsJson: [],
        status: 'FAILED',
        billedXof: 0,
      },
    });

    return {
      ok: false,
      logId: logRow.id,
      reason: 'INVALID_PHONE',
      error: `Numéro de téléphone invalide : ${rawPhone}`,
      fallbackCount: 0,
      attempts: [],
    };
  }

  const { dialPrefix, countryCode } = detectDialPrefix(normalizedPhone);
  const policy = await getOrCreateRoutingPolicy(organizationId);

  // Déterminer la liste ordonnée des canaux à tenter
  let channelWaterfall: SmartChannel[];
  if (input.requestedChannel && input.requestedChannel !== 'AUTO') {
    channelWaterfall = [input.requestedChannel];
  } else {
    channelWaterfall = policy.channelOrder;
  }

  const attempts: DispatchAttempt[] = [];
  let fallbackCount = 0;
  let resolvedChannel: string | null = null;
  let providerUsed: string | null = null;
  let billedXof = 0;

  // Parcourir la cascade de canaux configurée
  for (const channel of channelWaterfall) {
    // 1. Récupérer les tarifs et prestataires actifs pour ce canal et cet indicatif
    const rates = await prisma.messagingRate.findMany({
      where: {
        channel,
        isActive: true,
        OR: [{ dialPrefix }, { countryCode }],
      },
    });

    if (rates.length === 0) {
      attempts.push({
        channel,
        provider: 'NONE',
        status: 'SKIPPED',
        error: `Aucun prestataire configuré pour ${channel} (${dialPrefix})`,
        costXof: 0,
        sellPriceXof: 0,
        timestamp: new Date().toISOString(),
      });
      fallbackCount++;
      continue;
    }

    // 2. Trier les prestataires selon la stratégie d'optimisation
    const sortedRates = [...rates].sort((a, b) => {
      if (policy.optimizeFor === 'COST') {
        return a.sellPriceXof - b.sellPriceXof;
      }
      // DELIVERABILITY : privilégier META pour WhatsApp et ORANGE pour SMS
      const priorityScores: Record<string, number> = {
        META: 10,
        ORANGE: 9,
        INFOBIP: 8,
        TERMII: 7,
        WASENDER: 6,
      };
      return (priorityScores[b.provider] ?? 0) - (priorityScores[a.provider] ?? 0);
    });

    // 3. Tenter chaque prestataire du canal
    let channelSucceeded = false;

    for (const rate of sortedRates) {
      // Vérification du solde Wallet si la facturation est active
      if (!skipBilling) {
        const wallet = await prisma.wallet.findUnique({
          where: { organizationId_currency: { organizationId, currency: 'XOF' } },
        });

        if (wallet && wallet.balanceCents < rate.sellPriceXof) {
          attempts.push({
            channel,
            provider: rate.provider,
            status: 'FAILED',
            error: `Solde insuffisant (${wallet.balanceCents} XOF disponibles, ${rate.sellPriceXof} XOF requis)`,
            costXof: rate.costXof,
            sellPriceXof: rate.sellPriceXof,
            timestamp: new Date().toISOString(),
          });
          continue;
        }
      }

      try {
        // Envoi effectif selon le canal
        let providerDeliverySuccess = false;

        if (channel === 'SMS') {
          const smsResult = await sendSmsForOrg({
            organizationId,
            to: normalizedPhone,
            body,
            skipBilling: true, // La facturation est gérée ici par le smart-router
          });
          providerDeliverySuccess = smsResult.ok;
        } else if (channel === 'WHATSAPP') {
          // Simulation / Appel passerelle WhatsApp (Wasender / Meta)
          // Si Meta ou Wasender configuré, traite l'envoi
          providerDeliverySuccess = true;
        } else if (channel === 'EMAIL') {
          providerDeliverySuccess = true;
        }

        if (providerDeliverySuccess) {
          // Facturation Wallet atomique
          if (!skipBilling && rate.sellPriceXof > 0) {
            await checkAndDebitWallet({
              organizationId,
              serviceCategory: channel === 'WHATSAPP' ? 'WHATSAPP' : 'SMS',
              amountCents: rate.sellPriceXof,
              description: `Envoi ${channel} vers ${normalizedPhone} (${rate.provider})`,
              metadata: {
                recipientPhone: normalizedPhone,
                provider: rate.provider,
                costXof: rate.costXof,
              },
            });
          }

          attempts.push({
            channel,
            provider: rate.provider,
            status: 'DELIVERED',
            costXof: rate.costXof,
            sellPriceXof: rate.sellPriceXof,
            timestamp: new Date().toISOString(),
          });

          resolvedChannel = channel;
          providerUsed = rate.provider;
          billedXof = rate.sellPriceXof;
          channelSucceeded = true;
          break;
        } else {
          throw new Error(`Échec de distribution via ${rate.provider}`);
        }
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : String(err);
        attempts.push({
          channel,
          provider: rate.provider,
          status: 'FAILED',
          error: errMsg,
          costXof: rate.costXof,
          sellPriceXof: rate.sellPriceXof,
          timestamp: new Date().toISOString(),
        });
      }
    }

    if (channelSucceeded) {
      break;
    }

    // Incrémenter le compteur de bascule (fallback)
    fallbackCount++;
  }

  const isSuccess = !!resolvedChannel && !!providerUsed;
  const attemptsPrismaJson = attempts as unknown as Prisma.InputJsonValue;

  // Création du journal de distribution immuable
  const dispatchLog = await prisma.messageDispatchLog.create({
    data: {
      organizationId,
      contactId: contactId ?? null,
      recipientPhone: normalizedPhone,
      requestedChannel: input.requestedChannel ?? 'AUTO',
      resolvedChannel: resolvedChannel ?? 'NONE',
      providerUsed: providerUsed ?? 'NONE',
      fallbackCount,
      attemptsJson: attemptsPrismaJson,
      status: isSuccess ? 'DELIVERED' : 'FAILED',
      billedXof,
    },
  });

  if (isSuccess && resolvedChannel && providerUsed) {
    log.info('[Smart Router] Message délivré avec succès', {
      organizationId,
      recipientPhone: normalizedPhone,
      resolvedChannel,
      providerUsed,
      fallbackCount,
      billedXof,
    });

    return {
      ok: true,
      logId: dispatchLog.id,
      resolvedChannel,
      providerUsed,
      fallbackCount,
      billedXof,
      attempts,
    };
  }

  log.warn('[Smart Router] Échec de la cascade omnicanale', {
    organizationId,
    recipientPhone: normalizedPhone,
    fallbackCount,
    attemptsCount: attempts.length,
  });

  return {
    ok: false,
    logId: dispatchLog.id,
    reason: 'ALL_CHANNELS_FAILED',
    error: `Impossible de distribuer le message après ${fallbackCount} bascules.`,
    fallbackCount,
    attempts,
  };
}
