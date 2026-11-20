import { getRedis } from '@/lib/server/redis';
import { log } from '@/lib/server/observability/log';

const DAILY_LIMIT = 100;

// Fallback in-memory store for local development or when Redis is unconfigured
const memoryQuotaStore = new Map<string, { count: number; date: string }>();

export interface SocialSearchQuotaResult {
  allowed: boolean;
  usedToday: number;
  limit: number;
  remaining: number;
}

/**
 * Gère le quota journalier de recherches et veilles (100/jour par organisation)
 * via Upstash Redis (INCR avec TTL 24h)
 */
export async function getSocialSearchQuota(
  organizationId: string,
): Promise<SocialSearchQuotaResult> {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const key = `social_search:${organizationId}:${today}`;
  const redis = getRedis();

  let used = 0;

  if (redis) {
    try {
      const val = await redis.get<number>(key);
      used = typeof val === 'number' ? val : Number(val || 0);
    } catch (err) {
      log.warn('[SocialQuota] Redis get failed, using memory fallback', {
        error: err instanceof Error ? err.message : String(err),
      });
      used = getMemoryCount(organizationId, today);
    }
  } else {
    used = getMemoryCount(organizationId, today);
  }

  return {
    allowed: used < DAILY_LIMIT,
    usedToday: used,
    limit: DAILY_LIMIT,
    remaining: Math.max(0, DAILY_LIMIT - used),
  };
}

/**
 * Incrémente le compteur de recherches journalier
 */
export async function incrementSocialSearchQuota(
  organizationId: string,
): Promise<SocialSearchQuotaResult> {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const key = `social_search:${organizationId}:${today}`;
  const redis = getRedis();

  let used = 1;

  if (redis) {
    try {
      used = await redis.incr(key);
      if (used === 1) {
        // Définition du TTL de 24h (86400s) au premier incrément
        await redis.expire(key, 86400);
      }
    } catch (err) {
      log.warn('[SocialQuota] Redis incr failed, using memory fallback', {
        error: err instanceof Error ? err.message : String(err),
      });
      used = incrementMemoryCount(organizationId, today);
    }
  } else {
    used = incrementMemoryCount(organizationId, today);
  }

  return {
    allowed: used <= DAILY_LIMIT,
    usedToday: used,
    limit: DAILY_LIMIT,
    remaining: Math.max(0, DAILY_LIMIT - used),
  };
}

function getMemoryCount(organizationId: string, date: string): number {
  const record = memoryQuotaStore.get(organizationId);
  if (!record || record.date !== date) return 0;
  return record.count;
}

function incrementMemoryCount(organizationId: string, date: string): number {
  const record = memoryQuotaStore.get(organizationId);
  if (!record || record.date !== date) {
    memoryQuotaStore.set(organizationId, { count: 1, date });
    return 1;
  }
  record.count += 1;
  return record.count;
}
