import { getRedis } from '@/lib/server/redis';
import { prisma } from '@/lib/server/prisma';
import { checkAndDebitWallet, getOrCreateWallet } from './wallet';
import type { ServiceType } from '@prisma/client';
import { log } from '@/lib/server/observability/log';

const REDIS_BALANCE_TTL_SECONDS = 60; // 1 minute TTL pour le cache de solde

export class RebillingEngine {
  /**
   * Fast-Path Redis : Vérifie instantanément si l'organisation dispose des fonds requis
   * sans solliciter Neon PostgreSQL si le solde est présent dans le cache Upstash.
   * Élimine les goulots d'étranglement même avec 500+ requêtes concurrentes.
   */
  static async checkFunds(organizationId: string, minCents: number): Promise<boolean> {
    if (!organizationId) return false;
    if (minCents <= 0) return true;

    const redis = getRedis();
    const cacheKey = `wallet:balance:${organizationId}`;

    if (redis) {
      try {
        const cached = await redis.get(cacheKey);
        if (cached !== null && cached !== undefined) {
          const balance = typeof cached === 'number' ? cached : parseInt(String(cached), 10);
          if (!Number.isNaN(balance)) {
            return balance >= minCents;
          }
        }
      } catch (err) {
        log.warn('Fast-path Redis balance check error, falling back to database', {
          organizationId,
          err: err instanceof Error ? err.message : String(err),
        });
      }
    }

    // Cache miss ou Redis absent : lecture directe PostgreSQL
    const wallet = await prisma.wallet.findFirst({
      where: { organizationId },
      select: { balanceCents: true },
    });

    const balance = wallet?.balanceCents ?? 0;

    // Mise en cache asynchrone du solde lu
    if (redis) {
      redis.set(cacheKey, String(balance), { ex: REDIS_BALANCE_TTL_SECONDS }).catch(() => {});
    }

    return balance >= minCents;
  }

  /**
   * Écrit la transaction définitive dans Neon PostgreSQL (Grand Livre immuable + Débit atomique)
   * et synchronise immédiatement le cache Redis Upstash avec le nouveau solde.
   */
  static async chargeUsage(params: {
    organizationId: string;
    category: ServiceType;
    providerCostCents: number;
    description: string;
    markupMultiplier?: number | undefined;
    metadata?: Record<string, unknown> | undefined;
  }): Promise<{
    success: boolean;
    billedCents: number;
    profitCents: number;
    remainingBalanceCents: number;
    ledgerEntryId?: string | undefined;
  }> {
    const {
      organizationId,
      category,
      providerCostCents,
      description,
      markupMultiplier = 4.0, // Marge par défaut x4 pour l'IA
      metadata = {},
    } = params;

    const billedCents = Math.ceil(providerCostCents * markupMultiplier);
    const profitCents = billedCents - providerCostCents;

    // 1. Débit atomique PostgreSQL (concurrency-safe avec rollback si solde insuffisant)
    const debitRes = await checkAndDebitWallet({
      organizationId,
      serviceCategory: category,
      amountCents: billedCents,
      description,
      metadata: {
        ...metadata,
        providerCostCents,
        markupMultiplier,
        profitCents,
      },
    });

    if (!debitRes.success) {
      // Invalidation du cache pour forcer un rafraîchissement au prochain appel
      const redis = getRedis();
      if (redis) {
        await redis.del(`wallet:balance:${organizationId}`).catch(() => {});
      }

      throw new Error(`Solde insuffisant pour finaliser la facturation ${category}.`);
    }

    const remainingBalanceCents = debitRes.balanceRemainingCents ?? 0;

    // 2. Synchronisation instantanée du cache Redis avec le nouveau solde
    const redis = getRedis();
    if (redis) {
      redis
        .set(`wallet:balance:${organizationId}`, String(remainingBalanceCents), {
          ex: REDIS_BALANCE_TTL_SECONDS,
        })
        .catch(() => {});
    }

    return {
      success: true,
      billedCents,
      profitCents,
      remainingBalanceCents,
      ledgerEntryId: debitRes.ledgerEntryId,
    };
  }

  /**
   * Invalide ou force la mise à jour du cache de solde
   */
  static async invalidateCache(organizationId: string): Promise<void> {
    const redis = getRedis();
    if (redis) {
      await redis.del(`wallet:balance:${organizationId}`).catch(() => {});
    }
  }

  /**
   * Recharge le cache Upstash avec le solde exact
   */
  static async warmCache(organizationId: string): Promise<number> {
    const wallet = await getOrCreateWallet(organizationId);
    const redis = getRedis();
    if (redis) {
      await redis
        .set(`wallet:balance:${organizationId}`, String(wallet.balanceCents), {
          ex: REDIS_BALANCE_TTL_SECONDS,
        })
        .catch(() => {});
    }
    return wallet.balanceCents;
  }
}
