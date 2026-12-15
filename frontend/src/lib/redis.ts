import { Redis } from '@upstash/redis';

const globalForRedis = globalThis as unknown as {
  redis: Redis | undefined;
};

export const redis =
  globalForRedis.redis ??
  (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : undefined);

/**
 * Normalise le préfixe projet (ex: REDIS_PREFIX="syncrolum:" -> "syncrolum:")
 * afin d'éviter les collisions lorsque plusieurs projets partagent le même Redis.
 */
export function getRedisPrefix(): string {
  const raw = (process.env.REDIS_PREFIX ?? 'syncrolum:').trim();
  if (!raw) return 'syncrolum:';
  return raw.endsWith(':') ? raw : `${raw}:`;
}

export function prefixedKey(suffix: string): string {
  return `${getRedisPrefix()}${suffix.replace(/^:+/, '')}`;
}

export const CACHE_KEYS = {
  // Clé par organisation (préfixe appli + organizationId) : voir /api/workspaces.
  workspacesList: (organizationId: string) => prefixedKey(`${organizationId}:workspaces:list:v1`),
  socialPosts: (workspaceId?: string) => prefixedKey(`social:posts:${workspaceId ?? 'all'}:v1`),
};

export const CACHE_TTL_SECONDS = {
  workspaces: 120,
  socialPosts: 60,
};

export const INTELLIGENCE_CACHE_KEYS = {
  intelligenceAndAlerts: (workspaceId?: string) =>
    prefixedKey(`social:intelligence-alerts:${workspaceId ?? 'all'}:v1`),
};

export const INTELLIGENCE_CACHE_TTL_SECONDS = {
  intelligenceAndAlerts: 90,
};

export async function readCache<T>(key: string): Promise<T | null> {
  if (!redis) return null;
  try {
    return (await redis.get<T>(key)) ?? null;
  } catch (err) {
    console.warn('[Redis readCache fallback]', key, err);
    return null;
  }
}

export async function writeCache<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
  if (!redis) return;
  try {
    await redis.set(key, value, { ex: ttlSeconds });
  } catch (err) {
    console.warn('[Redis writeCache fallback]', key, err);
  }
}

export async function invalidateCacheKeys(keys: string[]): Promise<void> {
  if (!redis || keys.length === 0) return;
  try {
    await redis.del(...keys);
  } catch (err) {
    console.warn('[Redis invalidateCacheKeys fallback]', keys, err);
  }
}
