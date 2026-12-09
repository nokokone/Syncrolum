// V5.5 §F-C2 — pricing unit tests. Pure function, no mocks.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { computeCostCentsXof, getRateCard } from './pricing';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('getRateCard', () => {
  it('returns shipped defaults when env is empty', () => {
    const card = getRateCard();
    expect(card.smsCents).toBe(10);
    expect(card.emailCents).toBe(1);
    expect(card.aiTokenCentsPer10).toBe(2);
    expect(card.uploadPerMbCents).toBe(5);
  });

  it('respects env overrides', () => {
    vi.stubEnv('USAGE_PRICE_SMS_CENTS', '25');
    vi.stubEnv('USAGE_PRICE_EMAIL_CENTS', '3');
    const card = getRateCard();
    expect(card.smsCents).toBe(25);
    expect(card.emailCents).toBe(3);
    // Unset ones stay at defaults.
    expect(card.aiTokenCentsPer10).toBe(2);
  });

  it('ignores garbage env values and falls back to defaults', () => {
    vi.stubEnv('USAGE_PRICE_SMS_CENTS', 'not-a-number');
    vi.stubEnv('USAGE_PRICE_EMAIL_CENTS', '-5');
    const card = getRateCard();
    expect(card.smsCents).toBe(10);
    expect(card.emailCents).toBe(1);
  });
});

describe('computeCostCentsXof', () => {
  const card = {
    smsCents: 10,
    emailCents: 1,
    aiTokenCentsPer10: 2,
    uploadPerMbCents: 5,
  };

  it('returns 0 for empty counts', () => {
    expect(computeCostCentsXof('sms', 0n, card)).toBe(0);
    expect(computeCostCentsXof('email', 0n, card)).toBe(0);
  });

  it('prices SMS linearly', () => {
    expect(computeCostCentsXof('sms', 1n, card)).toBe(10);
    expect(computeCostCentsXof('sms', 42n, card)).toBe(420);
  });

  it('prices email linearly', () => {
    expect(computeCostCentsXof('email', 100n, card)).toBe(100);
  });

  it('prices ai_tokens with ceiling rounding', () => {
    // 10 tokens × 2 cents / 10 = 2 cents (exact — no rounding needed)
    expect(computeCostCentsXof('ai_tokens', 10n, card)).toBe(2);
    // 1 token × 2 / 10 = 0.2 → ceil → 1 cent (defensible: a single-
    // token call still bills something).
    expect(computeCostCentsXof('ai_tokens', 1n, card)).toBe(1);
    // 100 tokens → exactly 20 cents
    expect(computeCostCentsXof('ai_tokens', 100n, card)).toBe(20);
    // 11 tokens × 2 / 10 = 2.2 → ceil → 3 cents.
    expect(computeCostCentsXof('ai_tokens', 11n, card)).toBe(3);
  });

  it('prices upload_bytes rounded up to the next MB', () => {
    // Under 1 MB → 1 MB billable → 5 cents.
    expect(computeCostCentsXof('upload_bytes', 1_000n, card)).toBe(5);
    // Exactly 1 MB → 1 MB billable → 5 cents.
    expect(computeCostCentsXof('upload_bytes', 1_048_576n, card)).toBe(5);
    // 1 MB + 1 byte → 2 MB billable → 10 cents.
    expect(computeCostCentsXof('upload_bytes', 1_048_577n, card)).toBe(10);
    // 10 MB → 50 cents.
    expect(computeCostCentsXof('upload_bytes', BigInt(10 * 1_048_576), card)).toBe(50);
  });

  it('returns null for an unknown bucket', () => {
    expect(computeCostCentsXof('mystery', 10n, card)).toBeNull();
  });

  it('handles extremely large bigint counts without NaN', () => {
    // A tenant that uploaded "everything" — 1 PB. Still fits as cents
    // under MAX_SAFE_INTEGER by orders of magnitude.
    const petabyte = BigInt(1024) * BigInt(1024) * BigInt(1024) * BigInt(1_048_576);
    const cost = computeCostCentsXof('upload_bytes', petabyte, card);
    expect(cost).not.toBeNull();
    expect(Number.isFinite(cost!)).toBe(true);
  });
});
