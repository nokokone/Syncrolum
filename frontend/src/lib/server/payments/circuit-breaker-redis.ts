/**
 * V5 §F-S5 — Redis-backed circuit breaker.
 *
 * Why this file exists (and why it is NOT a modification of
 * `payments/circuit-breaker.ts`): the in-memory breaker is PROTECTED by
 * CLAUDE.md with the explicit "single-instance semantics by design"
 * invariant. Preserving that invariant keeps a trusted, dep-free unit
 * available for tests, dev and single-pod deploys. This file adds a
 * sibling class with the same public contract whose state lives in
 * Upstash Redis, so it is shared across pods and survives restarts. The
 * `provider-singleton.ts` module picks the Redis-backed one when
 * Upstash is configured and transparently falls back to the in-memory
 * one otherwise.
 *
 * State machine (same as the in-memory variant):
 *   CLOSED      → [N failures within windowMs]  → OPEN
 *   OPEN        → [cooldownMs elapsed]          → HALF_OPEN
 *   HALF_OPEN   → [1 success]                   → CLOSED
 *   HALF_OPEN   → [1 failure]                   → OPEN (cooldown resets)
 *
 * Redis keys (all namespaced by the breaker `name`):
 *   circuit:<name>:failures   — ZSET of recent failure timestamps, trimmed
 *                                to `windowMs`. Auto-expires via EXPIRE.
 *   circuit:<name>:openedAt   — SETEX with the unix-ms of the OPEN
 *                                transition. TTL = cooldownMs + windowMs.
 *   circuit:<name>:probe      — single-flight guard on the HALF_OPEN probe.
 *                                SET NX EX (~30s), auto-released on finish.
 *
 * Concurrency model: the state transitions tolerate small races (two
 * pods crossing the threshold "around the same instant"). The one piece
 * that truly matters — serializing the HALF_OPEN probe across pods — is
 * done with `SET NX`, which is atomic at the Redis side. Every other
 * decision tolerates a brief divergence because the breaker's
 * thresholds are themselves approximate (a rolling window counting
 * failures).
 *
 * Fallback: if the Redis client is `null` (dev / env missing), every
 * call delegates to the in-memory `CircuitBreaker` passed via
 * `fallback`. That path has the same single-instance limitation as
 * before — the point of F-S5 is to make PROD multi-pod safe, not to
 * add Redis to dev.
 *
 * Observability: `state()` and `retryAt()` stay synchronous for
 * backward compatibility with the protected file's contract. They
 * return the best-effort locally-cached view updated after each
 * `execute`. Use `stateAsync()` when you need an authoritative read
 * from a health probe.
 */
import 'server-only';
import type { Redis } from '@upstash/redis';
import {
  CircuitBreaker,
  CircuitOpenError,
  type CircuitBreakerOptions,
  type CircuitState,
} from './circuit-breaker';
import { createLogger } from '@/lib/server/logger';

const log = createLogger();

// Probe lock TTL — long enough to cover a slow upstream call, short
// enough that a crashed pod does not block the circuit forever. We
// pick 30s because typical charge calls here are sub-second and the
// outbox + circuit coordinate around 60s windows.
const PROBE_TTL_SECONDS = 30;

export class RedisCircuitBreaker {
  readonly name: string;
  private readonly failureThreshold: number;
  private readonly windowMs: number;
  private readonly cooldownMs: number;
  private readonly redis: Redis | null;
  private readonly fallback: CircuitBreaker;
  // Best-effort local view. Updated after each successful or failed
  // Redis-mediated `execute` so sync `state()` / `retryAt()` have
  // something sensible to return; not authoritative across pods.
  private cachedOpenedAt: number | null = null;

  constructor(opts: CircuitBreakerOptions & { redis: Redis | null; fallback?: CircuitBreaker }) {
    this.name = opts.name;
    this.failureThreshold = opts.failureThreshold ?? 5;
    this.windowMs = opts.windowMs ?? 30_000;
    this.cooldownMs = opts.cooldownMs ?? 60_000;
    this.redis = opts.redis;
    // When Redis is absent the in-memory fallback does the work. The
    // caller may inject one (handy for tests); otherwise we build a
    // local one with the same thresholds.
    this.fallback =
      opts.fallback ??
      new CircuitBreaker({
        name: opts.name,
        failureThreshold: this.failureThreshold,
        windowMs: this.windowMs,
        cooldownMs: this.cooldownMs,
      });
  }

  private key(suffix: 'failures' | 'openedAt' | 'probe'): string {
    return `circuit:${this.name}:${suffix}`;
  }

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    // No Redis configured → identical single-instance behavior.
    if (!this.redis) return this.fallback.execute(fn);

    let openedAt: number | null;
    try {
      // Upstash returns the number back when it was SET as a number.
      // We defensively coerce in case a prior writer serialized as text.
      const raw = await this.redis.get<number | string | null>(this.key('openedAt'));
      openedAt = raw == null ? null : Number(raw);
      this.cachedOpenedAt = openedAt;
    } catch (err) {
      log.warn('circuit.redis.read_failed_fallback', {
        name: this.name,
        err: err instanceof Error ? err.message : String(err),
      });
      return this.fallback.execute(fn);
    }

    const now = Date.now();

    if (openedAt !== null && Number.isFinite(openedAt)) {
      const sinceOpen = now - openedAt;
      if (sinceOpen < this.cooldownMs) {
        // Still OPEN across the fleet.
        throw new CircuitOpenError(this.name, new Date(openedAt + this.cooldownMs));
      }

      // HALF_OPEN — single-flight probe across pods.
      let acquired: string | null = null;
      try {
        // `set nx ex` returns 'OK' when acquired, null when another
        // pod holds it. Typing in @upstash/redis is 'OK' | null for
        // `nx` writes.
        acquired = await this.redis.set(this.key('probe'), '1', {
          nx: true,
          ex: PROBE_TTL_SECONDS,
        });
      } catch (err) {
        log.warn('circuit.redis.probe_lock_failed_fallback', {
          name: this.name,
          err: err instanceof Error ? err.message : String(err),
        });
        return this.fallback.execute(fn);
      }
      if (acquired !== 'OK') {
        // Another pod is probing. Treat as still-open to avoid
        // thundering herd.
        throw new CircuitOpenError(this.name, new Date(openedAt + this.cooldownMs));
      }

      try {
        const out = await fn();
        // Probe recovered — fully clear fleet-wide state.
        await this.resetRedis().catch((err) => {
          log.warn('circuit.redis.reset_failed_after_probe_ok', {
            name: this.name,
            err: err instanceof Error ? err.message : String(err),
          });
        });
        return out;
      } catch (err) {
        // Probe failed — re-arm OPEN with a fresh cooldown. Must
        // overwrite the stale `openedAt` even though its TTL hasn't
        // expired yet, so the cooldown counts from Date.now() again
        // instead of from the original trip.
        const freshNow = Date.now();
        await this.markOpen(freshNow, { overwrite: true }).catch((writeErr) => {
          log.warn('circuit.redis.reopen_failed', {
            name: this.name,
            err: writeErr instanceof Error ? writeErr.message : String(writeErr),
          });
        });
        await this.redis.del(this.key('probe')).catch(() => {
          // probe will auto-expire; best effort.
        });
        throw err;
      }
    }

    // CLOSED path.
    try {
      return await fn();
    } catch (err) {
      await this.recordFailure(now).catch((writeErr) => {
        log.warn('circuit.redis.record_failure_failed', {
          name: this.name,
          err: writeErr instanceof Error ? writeErr.message : String(writeErr),
        });
      });
      throw err;
    }
  }

  /**
   * Record a failure in the rolling window. When the window count
   * reaches `failureThreshold`, atomically set `openedAt` (NX so the
   * first writer across pods wins; other writers see an OPEN state on
   * their next read).
   */
  private async recordFailure(now: number): Promise<void> {
    if (!this.redis) return;
    const failuresKey = this.key('failures');
    const member = `${now}-${Math.random().toString(36).slice(2, 10)}`;
    // Pipeline keeps the round-trip count at 1 instead of 4.
    const pipe = this.redis.pipeline();
    pipe.zadd(failuresKey, { score: now, member });
    pipe.zremrangebyscore(failuresKey, 0, now - this.windowMs);
    pipe.zcard(failuresKey);
    pipe.expire(failuresKey, Math.ceil(this.windowMs / 1000) + 10);
    const results = (await pipe.exec()) as unknown[];
    // zcard is the 3rd result.
    const card = typeof results[2] === 'number' ? (results[2] as number) : 0;
    if (card >= this.failureThreshold) {
      await this.markOpen(now);
    }
  }

  /**
   * Transition to OPEN. In the CLOSED-path threshold crossing we want
   * the first pod to win (NX), so later racing writers leave the
   * cooldown short and consistent. In the HALF_OPEN probe-failure
   * path we must overwrite the stale `openedAt` even while its TTL
   * is still alive — otherwise the cooldown would count from the
   * original trip, not from `Date.now()`. TTL = cooldown + window so
   * the key auto-cleans after a successful probe or a stale incident.
   */
  private async markOpen(now: number, opts: { overwrite?: boolean } = {}): Promise<void> {
    if (!this.redis) return;
    const ex = Math.ceil((this.cooldownMs + this.windowMs) / 1000) + 10;
    if (opts.overwrite) {
      await this.redis.set(this.key('openedAt'), now, { ex });
    } else {
      await this.redis.set(this.key('openedAt'), now, { nx: true, ex });
    }
    this.cachedOpenedAt = now;
  }

  private async resetRedis(): Promise<void> {
    if (!this.redis) return;
    await this.redis.del(this.key('openedAt'), this.key('failures'), this.key('probe'));
    this.cachedOpenedAt = null;
  }

  /**
   * Best-effort local view of the state. Updated after each `execute`
   * so sync callers (dashboards, test assertions) get a sensible
   * answer. Use `stateAsync()` for an authoritative Redis read.
   */
  state(): CircuitState {
    if (!this.redis) return this.fallback.state();
    if (this.cachedOpenedAt === null) return 'closed';
    if (Date.now() - this.cachedOpenedAt >= this.cooldownMs) return 'half-open';
    return 'open';
  }

  /** Authoritative read from Redis — for `/readyz` probes. */
  async stateAsync(): Promise<CircuitState> {
    if (!this.redis) return this.fallback.state();
    try {
      const raw = await this.redis.get<number | string | null>(this.key('openedAt'));
      const openedAt = raw == null ? null : Number(raw);
      this.cachedOpenedAt = openedAt;
      if (openedAt === null || !Number.isFinite(openedAt)) return 'closed';
      if (Date.now() - openedAt >= this.cooldownMs) return 'half-open';
      return 'open';
    } catch {
      // On transient Redis error, lean on the local cache rather than
      // pretend the circuit is closed. Conservative.
      return this.state();
    }
  }

  retryAt(): Date {
    if (!this.redis) return this.fallback.retryAt();
    if (this.cachedOpenedAt === null) return new Date();
    return new Date(this.cachedOpenedAt + this.cooldownMs);
  }

  /**
   * Force-reset across the fleet. Returns immediately once Redis
   * acknowledges the DEL. Useful for admin dashboards.
   */
  async reset(): Promise<void> {
    if (!this.redis) {
      this.fallback.reset();
      return;
    }
    try {
      await this.resetRedis();
    } catch (err) {
      log.warn('circuit.redis.reset_failed', {
        name: this.name,
        err: err instanceof Error ? err.message : String(err),
      });
      // Clear the local cache anyway so the next `execute` revisits Redis
      // without using stale cached state.
      this.cachedOpenedAt = null;
    }
  }
}

// Re-export the typed error so callers that `import { CircuitOpenError }
// from '.../circuit-breaker-redis'` do not need to also know about the
// in-memory file.
export { CircuitOpenError, type CircuitBreakerOptions, type CircuitState };
