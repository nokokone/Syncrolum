import { prisma } from '@/lib/server/prisma';
import { log } from '@/lib/server/observability/log';
import { incrementUsage } from '@/lib/server/usage';
import { decryptCredentials } from './crypto';
import { detectCountry, normalizeE164 } from './country';
import { requireProvider } from './registry';
import { SmsProviderError } from './types';
import {
  checkAndDebitWallet,
  creditWallet,
  calculateServiceCost,
} from '@/lib/syncrolum/billing/wallet';

export type DispatchResult =
  | {
      ok: true;
      logId: string;
      providerConfigId: string;
      providerMessageId: string;
      attempts: number;
      billedCents?: number;
    }
  | {
      ok: false;
      logId: string;
      reason: 'NO_ROUTE' | 'ALL_FAILED' | 'INVALID_NUMBER' | 'FUNDS_EXHAUSTED';
      error?: string;
      attempts: number;
    };

/**
 * Resolve the ordered list of provider configs to try for a given
 * organization + country. Rules (first match wins):
 *   1. Explicit SmsRoutingRule for the country, ordered by position.
 *   2. Explicit SmsRoutingRule for 'DEFAULT'.
 *   3. All active provider configs for the org, ordered by priority ASC,
 *      filtered by `allowedCountries` (empty allowedCountries = covers all).
 */
async function resolveRoute(organizationId: string, country: string | null) {
  const effectiveCountry = country ?? 'DEFAULT';

  // 1. Country-specific rule
  const countryRule = await prisma.smsRoutingRule.findUnique({
    where: { organizationId_country: { organizationId, country: effectiveCountry } },
    include: {
      providers: {
        orderBy: { position: 'asc' },
        include: { providerConfig: true },
      },
    },
  });

  const extract = (rule: typeof countryRule) =>
    rule?.providers.map((p) => p.providerConfig).filter((pc) => pc.isActive) ?? [];

  const fromCountry = extract(countryRule);
  if (fromCountry.length) return fromCountry;

  // 2. DEFAULT rule
  if (effectiveCountry !== 'DEFAULT') {
    const defaultRule = await prisma.smsRoutingRule.findUnique({
      where: { organizationId_country: { organizationId, country: 'DEFAULT' } },
      include: {
        providers: {
          orderBy: { position: 'asc' },
          include: { providerConfig: true },
        },
      },
    });
    const fromDefault = extract(defaultRule);
    if (fromDefault.length) return fromDefault;
  }

  // 3. Fallback — all active configs by priority. Filter by allowedCountries.
  const all = await prisma.smsProviderConfig.findMany({
    where: { organizationId, isActive: true },
    orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
  });
  if (!country) return all;
  return all.filter((c) => c.allowedCountries.length === 0 || c.allowedCountries.includes(country));
}

/**
 * Send an SMS for the given organization, with per-country routing + automatic
 * failover across providers in the resolved route. Every attempt is logged;
 * the final log row is updated with the outcome.
 */
export async function sendSmsForOrg(input: {
  organizationId: string;
  to: string;
  body: string;
  skipBilling?: boolean;
}): Promise<DispatchResult> {
  const e164 = normalizeE164(input.to);
  if (!e164) {
    const row = await prisma.smsMessageLog.create({
      data: {
        organizationId: input.organizationId,
        toNumber: input.to,
        body: input.body,
        status: 'FAILED',
        errorMessage: 'INVALID_NUMBER',
      },
    });
    return { ok: false, logId: row.id, reason: 'INVALID_NUMBER', attempts: 0 };
  }

  const country = detectCountry(e164);
  const route = await resolveRoute(input.organizationId, country);

  const logRow = await prisma.smsMessageLog.create({
    data: {
      organizationId: input.organizationId,
      toNumber: e164,
      body: input.body,
      country,
      status: 'PENDING',
    },
  });

  // Facturation prépayée SaaS Mode (Rebilling)
  const segments = Math.max(1, Math.ceil(input.body.length / 160));
  const cost = calculateServiceCost('SMS', segments);
  let debited = false;
  let debitLedgerId: string | undefined;

  if (!input.skipBilling) {
    const debitRes = await checkAndDebitWallet({
      organizationId: input.organizationId,
      serviceCategory: 'SMS',
      amountCents: cost.billedCents,
      description: `SMS vers ${e164} (${segments} segment${segments > 1 ? 's' : ''})`,
      metadata: {
        to: e164,
        segments,
        providerCostCents: cost.providerCostCents,
        billedCents: cost.billedCents,
      },
    });

    if (!debitRes.success) {
      await prisma.smsMessageLog.update({
        where: { id: logRow.id },
        data: {
          status: 'FAILED',
          errorMessage: 'FUNDS_EXHAUSTED: Solde du portefeuille insuffisant.',
        },
      });
      return {
        ok: false,
        logId: logRow.id,
        reason: 'FUNDS_EXHAUSTED',
        error: 'Solde insuffisant sur le portefeuille virtuel pour envoyer ce SMS.',
        attempts: 0,
      };
    }

    debited = true;
    debitLedgerId = debitRes.ledgerEntryId;
  }

  if (route.length === 0) {
    if (debited) {
      await creditWallet({
        organizationId: input.organizationId,
        amountCents: cost.billedCents,
        description: `Remboursement suite à absence de route SMS (${country ?? 'DEFAULT'})`,
        serviceCategory: 'SMS',
        metadata: { originalDebitLedgerId: debitLedgerId, to: e164 },
      }).catch((err) => {
        log.error('Échec du remboursement automatique sur NO_ROUTE', {
          err,
          organizationId: input.organizationId,
        });
      });
    }

    await prisma.smsMessageLog.update({
      where: { id: logRow.id },
      data: { status: 'NO_ROUTE', errorMessage: 'Aucun fournisseur SMS configuré pour ce pays.' },
    });
    return { ok: false, logId: logRow.id, reason: 'NO_ROUTE', attempts: 0 };
  }

  let attempts = 0;
  let lastError: string | undefined;

  for (const config of route) {
    attempts++;
    try {
      const provider = requireProvider(config.providerKey);
      const credentials = decryptCredentials(config.credentialsEnc);
      const result = await provider.send({
        to: e164,
        body: input.body,
        from: config.fromAddress,
        credentials,
      });

      // Success — update log + bump provider counters
      await prisma.$transaction([
        prisma.smsMessageLog.update({
          where: { id: logRow.id },
          data: {
            status: 'SENT',
            providerConfigId: config.id,
            providerMessageId: result.providerMessageId,
            fromNumber: config.fromAddress,
            attempts,
            errorMessage: null,
          },
        }),
        prisma.smsProviderConfig.update({
          where: { id: config.id },
          data: {
            totalSent: { increment: 1 },
            lastSendAt: new Date(),
          },
        }),
      ]);

      // V5.5 §F-C1 — fire-and-forget: 1 SMS = 1 unit in the 'sms' bucket.
      void incrementUsage(input.organizationId, 'sms', 1);

      return {
        ok: true,
        logId: logRow.id,
        providerConfigId: config.id,
        providerMessageId: result.providerMessageId,
        attempts,
        billedCents: cost.billedCents,
      };
    } catch (err) {
      const msg =
        err instanceof SmsProviderError
          ? err.message
          : err instanceof Error
            ? err.message
            : String(err);
      lastError = msg;
      log.warn('sms.dispatch.provider_failed', {
        providerConfigId: config.id,
        providerKey: config.providerKey,
        error: msg,
      });
      await prisma.smsProviderConfig.update({
        where: { id: config.id },
        data: {
          totalFailed: { increment: 1 },
          lastErrorAt: new Date(),
          lastErrorMessage: msg.slice(0, 500),
        },
      });

      // Non-retryable client errors still cause fallover: the next provider
      // might accept what this one rejects (bad sender ID, etc.).
      continue;
    }
  }

  // Si tous les fournisseurs ont échoué, remboursement immédiat du montant débité
  if (debited) {
    await creditWallet({
      organizationId: input.organizationId,
      amountCents: cost.billedCents,
      description: `Remboursement suite à échec de transmission SMS vers ${e164}`,
      serviceCategory: 'SMS',
      metadata: { originalDebitLedgerId: debitLedgerId, to: e164 },
    }).catch((err) => {
      log.error('Échec du remboursement automatique sur SMS échoué', {
        err,
        organizationId: input.organizationId,
      });
    });
  }

  await prisma.smsMessageLog.update({
    where: { id: logRow.id },
    data: {
      status: 'FAILED',
      attempts,
      errorMessage: lastError ?? 'ALL_PROVIDERS_FAILED',
    },
  });
  return {
    ok: false,
    logId: logRow.id,
    reason: 'ALL_FAILED',
    error: lastError ?? '',
    attempts,
  };
}
