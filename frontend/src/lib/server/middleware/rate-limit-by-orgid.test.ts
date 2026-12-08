import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Fix E-06 : smoke tests du limiter par organisation. On ne cherche pas
// à rejouer la logique Redis (déjà couverte par RedisRateLimitStore),
// mais à verrouiller :
//   - fail-open en dev si Upstash est absent,
//   - fail-closed (503) en production si Upstash est absent,
//   - 429 au-dessus du seuil,
//   - pass-through en dessous.

const mockIncr = vi.fn();
const mockExpire = vi.fn();

vi.mock('@/lib/server/redis', () => ({
  get redis() {
    // dynamic so each test can toggle null / mock
    return (globalThis as { __REDIS__?: unknown }).__REDIS__ ?? null;
  },
}));

function makeFakeRedis() {
  mockIncr.mockReset();
  mockExpire.mockReset();
  return {
    incr: (...args: unknown[]) => mockIncr(...args),
    expire: (...args: unknown[]) => mockExpire(...args),
  };
}

describe('enforceOrgRateLimit', () => {
  const ORIGINAL_NODE_ENV = process.env.NODE_ENV;

  beforeEach(() => {
    (globalThis as { __REDIS__?: unknown }).__REDIS__ = null;
    // Reset bucket thresholds env overrides
    delete process.env.RATE_LIMIT_ORG_AI_WINDOW_MS;
    delete process.env.RATE_LIMIT_ORG_AI_MAX;
  });

  afterEach(() => {
    vi.stubEnv('NODE_ENV', ORIGINAL_NODE_ENV ?? 'test');
    vi.unstubAllEnvs();
    (globalThis as { __REDIS__?: unknown }).__REDIS__ = null;
  });

  it('fails open in dev when Redis is absent', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const { enforceOrgRateLimit } = await import('./rate-limit-by-orgid');
    const res = await enforceOrgRateLimit('org_1', 'ai');
    expect(res).toBeNull();
  });

  it('fails closed with 503 in production when Redis is absent', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const { enforceOrgRateLimit } = await import('./rate-limit-by-orgid');
    const res = await enforceOrgRateLimit('org_1', 'ai');
    expect(res).not.toBeNull();
    expect(res!.status).toBe(503);
    const body = await res!.json();
    expect(body.error).toBe('RATE_LIMIT_BACKEND_UNAVAILABLE');
  });

  it('returns null below the bucket threshold', async () => {
    (globalThis as { __REDIS__?: unknown }).__REDIS__ = makeFakeRedis();
    mockIncr.mockResolvedValue(1);
    mockExpire.mockResolvedValue(1);
    const { enforceOrgRateLimit } = await import('./rate-limit-by-orgid');
    const res = await enforceOrgRateLimit('org_1', 'ai');
    expect(res).toBeNull();
  });

  it('returns 429 once the bucket threshold is exceeded', async () => {
    (globalThis as { __REDIS__?: unknown }).__REDIS__ = makeFakeRedis();
    // Default ai bucket: 60/min — simulate the 61st call.
    mockIncr.mockResolvedValue(61);
    mockExpire.mockResolvedValue(1);
    const { enforceOrgRateLimit } = await import('./rate-limit-by-orgid');
    const res = await enforceOrgRateLimit('org_1', 'ai');
    expect(res).not.toBeNull();
    expect(res!.status).toBe(429);
    const body = await res!.json();
    expect(body.error).toBe('TOO_MANY_REQUESTS');
    expect(body.bucket).toBe('ai');
    expect(res!.headers.get('Retry-After')).toBeDefined();
    expect(res!.headers.get('X-RateLimit-Bucket')).toBe('ai');
  });

  it('honors env overrides for bucket window and max', async () => {
    (globalThis as { __REDIS__?: unknown }).__REDIS__ = makeFakeRedis();
    process.env.RATE_LIMIT_ORG_AI_MAX = '2';
    process.env.RATE_LIMIT_ORG_AI_WINDOW_MS = '10000';
    mockIncr.mockResolvedValue(3);
    mockExpire.mockResolvedValue(1);
    const { enforceOrgRateLimit } = await import('./rate-limit-by-orgid');
    const res = await enforceOrgRateLimit('org_1', 'ai');
    expect(res).not.toBeNull();
    expect(res!.status).toBe(429);
  });
});
