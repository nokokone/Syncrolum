// V5 §F-S5 — unit tests for the Redis-backed circuit breaker.
//
// Strategy: mock the Upstash client with a minimal in-memory fake that
// honors just the three commands we use (get, set with ex/nx, del, zadd,
// zcard, zremrangebyscore, expire, pipeline). The goal is to test our
// state-machine logic, not Upstash itself. For `vi.useFakeTimers` we
// drive `Date.now()` directly via `vi.setSystemTime`.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { RedisCircuitBreaker, CircuitOpenError } from './circuit-breaker-redis';

type Entry = {
  value: unknown;
  // Unix-ms expiry. Undefined means never.
  expiresAt?: number;
};

// Pipeline accumulator. Matches the subset of the @upstash/redis
// pipeline API that RedisCircuitBreaker actually calls.
interface PipelineOp {
  op: 'zadd' | 'zremrangebyscore' | 'zcard' | 'expire';
  args: unknown[];
}

class FakeRedis {
  private readonly store = new Map<string, Entry>();
  private readonly zsets = new Map<string, Map<string, number>>();

  private now(): number {
    return Date.now();
  }

  private alive(e: Entry | undefined): boolean {
    if (!e) return false;
    if (e.expiresAt && e.expiresAt < this.now()) return false;
    return true;
  }

  async get<T>(key: string): Promise<T | null> {
    const e = this.store.get(key);
    if (!this.alive(e)) {
      this.store.delete(key);
      return null;
    }
    return (e!.value as T) ?? null;
  }

  async set(
    key: string,
    value: unknown,
    opts: { nx?: boolean; ex?: number } = {},
  ): Promise<'OK' | null> {
    const existing = this.store.get(key);
    if (opts.nx && this.alive(existing)) return null;
    const expiresAt = opts.ex ? this.now() + opts.ex * 1000 : undefined;
    const entry: Entry = expiresAt !== undefined ? { value, expiresAt } : { value };
    this.store.set(key, entry);
    return 'OK';
  }

  async del(...keys: string[]): Promise<number> {
    let n = 0;
    for (const k of keys) {
      if (this.store.delete(k)) n++;
      if (this.zsets.delete(k)) n++;
    }
    return n;
  }

  pipeline() {
    const ops: PipelineOp[] = [];
    const zsets = this.zsets;
    const chain = {
      zadd(key: string, member: { score: number; member: string }) {
        ops.push({ op: 'zadd', args: [key, member] });
        return chain;
      },
      zremrangebyscore(key: string, min: number, max: number) {
        ops.push({ op: 'zremrangebyscore', args: [key, min, max] });
        return chain;
      },
      zcard(key: string) {
        ops.push({ op: 'zcard', args: [key] });
        return chain;
      },
      expire(key: string, seconds: number) {
        ops.push({ op: 'expire', args: [key, seconds] });
        return chain;
      },
      async exec() {
        const results: unknown[] = [];
        for (const op of ops) {
          if (op.op === 'zadd') {
            const [key, m] = op.args as [string, { score: number; member: string }];
            let set = zsets.get(key);
            if (!set) {
              set = new Map();
              zsets.set(key, set);
            }
            set.set(m.member, m.score);
            results.push(1);
          } else if (op.op === 'zremrangebyscore') {
            const [key, min, max] = op.args as [string, number, number];
            const set = zsets.get(key);
            let removed = 0;
            if (set) {
              for (const [member, score] of set) {
                if (score >= min && score <= max) {
                  set.delete(member);
                  removed++;
                }
              }
            }
            results.push(removed);
          } else if (op.op === 'zcard') {
            const [key] = op.args as [string];
            const set = zsets.get(key);
            results.push(set?.size ?? 0);
          } else if (op.op === 'expire') {
            // Our fake does not model separate TTLs on zsets; treat as noop.
            results.push(1);
          }
        }
        return results;
      },
    };
    return chain;
  }

  // Exposed for test assertions on internals.
  __raw(key: string): Entry | undefined {
    return this.store.get(key);
  }
  __zsize(key: string): number {
    return this.zsets.get(key)?.size ?? 0;
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('RedisCircuitBreaker (V5 F-S5)', () => {
  it('starts CLOSED and forwards calls', async () => {
    const redis = new FakeRedis();
    const cb = new RedisCircuitBreaker({ name: 't-closed', redis: redis as never });
    await expect(cb.execute(async () => 'ok')).resolves.toBe('ok');
    expect(cb.state()).toBe('closed');
  });

  it('opens after N failures within the window (and persists openedAt in Redis)', async () => {
    const redis = new FakeRedis();
    const cb = new RedisCircuitBreaker({
      name: 't-open',
      failureThreshold: 3,
      windowMs: 30_000,
      cooldownMs: 60_000,
      redis: redis as never,
    });
    const fn = vi.fn().mockRejectedValue(new Error('boom'));

    for (let i = 0; i < 3; i++) {
      await expect(cb.execute(fn)).rejects.toThrow('boom');
    }

    // Local cache + Redis both see OPEN.
    expect(cb.state()).toBe('open');
    const raw = redis.__raw('circuit:t-open:openedAt');
    expect(raw).toBeDefined();
    expect(Number(raw!.value)).toBe(Date.now());
  });

  it('refuses with CircuitOpenError while OPEN without invoking fn', async () => {
    const redis = new FakeRedis();
    const cb = new RedisCircuitBreaker({
      name: 't-refuse',
      failureThreshold: 2,
      cooldownMs: 60_000,
      redis: redis as never,
    });
    const fn = vi.fn().mockRejectedValue(new Error('boom'));

    await expect(cb.execute(fn)).rejects.toThrow();
    await expect(cb.execute(fn)).rejects.toThrow();
    expect(cb.state()).toBe('open');

    const callsAtTrip = fn.mock.calls.length;
    await expect(cb.execute(fn)).rejects.toBeInstanceOf(CircuitOpenError);
    expect(fn.mock.calls.length).toBe(callsAtTrip);
  });

  it('transitions OPEN → HALF_OPEN after cooldown + closes on probe success', async () => {
    const redis = new FakeRedis();
    const cb = new RedisCircuitBreaker({
      name: 't-recover',
      failureThreshold: 2,
      cooldownMs: 60_000,
      redis: redis as never,
    });
    const failing = vi.fn().mockRejectedValue(new Error('boom'));
    const ok = vi.fn().mockResolvedValue('up');

    await expect(cb.execute(failing)).rejects.toThrow();
    await expect(cb.execute(failing)).rejects.toThrow();
    expect(cb.state()).toBe('open');

    vi.advanceTimersByTime(60_001);
    // stateAsync does an authoritative read before transitioning.
    await expect(cb.stateAsync()).resolves.toBe('half-open');

    // Probe success closes the circuit across the fleet.
    await expect(cb.execute(ok)).resolves.toBe('up');
    expect(cb.state()).toBe('closed');
    // Redis state cleared.
    expect(redis.__raw('circuit:t-recover:openedAt')).toBeUndefined();
    expect(redis.__zsize('circuit:t-recover:failures')).toBe(0);
  });

  it('re-opens with a fresh cooldown when the HALF_OPEN probe fails', async () => {
    const redis = new FakeRedis();
    const cb = new RedisCircuitBreaker({
      name: 't-reopen',
      failureThreshold: 2,
      cooldownMs: 60_000,
      redis: redis as never,
    });
    const failing = vi.fn().mockRejectedValue(new Error('boom'));

    await expect(cb.execute(failing)).rejects.toThrow();
    await expect(cb.execute(failing)).rejects.toThrow();
    const firstOpenedAt = Number(redis.__raw('circuit:t-reopen:openedAt')!.value);

    vi.advanceTimersByTime(60_001);
    // Probe fails.
    await expect(cb.execute(failing)).rejects.toThrow('boom');

    const secondOpenedAt = Number(redis.__raw('circuit:t-reopen:openedAt')!.value);
    expect(secondOpenedAt).toBeGreaterThan(firstOpenedAt);
    expect(cb.state()).toBe('open');
  });

  it('serializes the HALF_OPEN probe across pods (single-flight)', async () => {
    const redis = new FakeRedis();
    const pod1 = new RedisCircuitBreaker({
      name: 't-singleflight',
      failureThreshold: 2,
      cooldownMs: 60_000,
      redis: redis as never,
    });
    const pod2 = new RedisCircuitBreaker({
      name: 't-singleflight',
      failureThreshold: 2,
      cooldownMs: 60_000,
      redis: redis as never,
    });
    const failing = vi.fn().mockRejectedValue(new Error('boom'));

    // Trip from pod1.
    await expect(pod1.execute(failing)).rejects.toThrow();
    await expect(pod1.execute(failing)).rejects.toThrow();

    vi.advanceTimersByTime(60_001);

    // pod1 starts a slow probe. pod2 arrives mid-flight → must get
    // CircuitOpenError, must not invoke fn.
    let resolveProbe!: (value: string) => void;
    const slow = vi.fn(
      () =>
        new Promise<string>((res) => {
          resolveProbe = res;
        }),
    );
    const pod1Probe = pod1.execute(slow);

    const pod2Fn = vi.fn().mockResolvedValue('from-pod-2');
    await expect(pod2.execute(pod2Fn)).rejects.toBeInstanceOf(CircuitOpenError);
    expect(pod2Fn).not.toHaveBeenCalled();

    // Let pod1's probe finish successfully.
    resolveProbe('from-pod-1');
    await expect(pod1Probe).resolves.toBe('from-pod-1');
    // Breaker is now closed for everyone.
    await expect(pod1.stateAsync()).resolves.toBe('closed');
  });

  it('falls back to the in-memory breaker when Redis is null', async () => {
    const cb = new RedisCircuitBreaker({
      name: 't-fallback',
      failureThreshold: 2,
      cooldownMs: 60_000,
      redis: null,
    });
    const failing = vi.fn().mockRejectedValue(new Error('boom'));

    await expect(cb.execute(failing)).rejects.toThrow();
    await expect(cb.execute(failing)).rejects.toThrow();
    // Even without Redis, the breaker still trips — using the fallback.
    expect(cb.state()).toBe('open');

    const fn = vi.fn().mockResolvedValue('nope');
    await expect(cb.execute(fn)).rejects.toBeInstanceOf(CircuitOpenError);
    expect(fn).not.toHaveBeenCalled();
  });

  it('reset() clears both the Redis state and the local cache', async () => {
    const redis = new FakeRedis();
    const cb = new RedisCircuitBreaker({
      name: 't-reset',
      failureThreshold: 2,
      cooldownMs: 60_000,
      redis: redis as never,
    });
    const failing = vi.fn().mockRejectedValue(new Error('boom'));

    await expect(cb.execute(failing)).rejects.toThrow();
    await expect(cb.execute(failing)).rejects.toThrow();
    expect(cb.state()).toBe('open');

    await cb.reset();
    expect(cb.state()).toBe('closed');
    expect(redis.__raw('circuit:t-reset:openedAt')).toBeUndefined();
  });

  it('a transient Redis read error falls back to in-memory and does not swallow fn errors', async () => {
    const redis = new FakeRedis();
    // Patch get to simulate a Redis outage.
    const original = redis.get.bind(redis);
    vi.spyOn(redis, 'get').mockRejectedValueOnce(new Error('upstash-timeout'));

    const cb = new RedisCircuitBreaker({
      name: 't-redis-down',
      failureThreshold: 2,
      cooldownMs: 60_000,
      redis: redis as never,
    });
    const fn = vi.fn().mockRejectedValue(new Error('upstream-boom'));

    // Even with Redis down, the fn error propagates (fallback.execute
    // recorded the failure, didn't catch).
    await expect(cb.execute(fn)).rejects.toThrow('upstream-boom');
    expect(fn).toHaveBeenCalledTimes(1);
    // Next call goes to Redis again (we only threw once).
    expect(await original('circuit:t-redis-down:openedAt')).toBeNull();
  });
});
