/**
 * V5.5 §F-C1 — per-tenant usage counters.
 *
 * Concurrent-safe increments on the OrganizationUsage model. Two callers
 * on the same (organizationId, bucket, period) never race: the unique
 * index backs the upsert, so Prisma serialises the writes at the DB
 * level. Fire-and-forget by design — the caller is NOT blocked by this
 * write, and a transient DB blip MUST NOT break a user-facing action
 * (sending a message, uploading a file, calling an AI). We log but
 * swallow.
 *
 * Usage:
 *   await incrementUsage(orgId, 'sms', 1);                 // 1 SMS sent
 *   await incrementUsage(orgId, 'email', 1);               // 1 email sent
 *   await incrementUsage(orgId, 'ai_tokens', totalTokens); // N tokens
 *   await incrementUsage(orgId, 'upload_bytes', fileSize); // N bytes
 *
 * Period defaults to today's daily key (YYYY-MM-DD, UTC). Pass `period`
 * explicitly for monthly rollups (YYYY-MM).
 */
import 'server-only';
import { prisma } from '@/lib/server/prisma';
import { createLogger } from '@/lib/server/logger';

const log = createLogger();

export type UsageBucket = 'sms' | 'email' | 'ai_tokens' | 'upload_bytes';

/**
 * Daily key in UTC, `YYYY-MM-DD`. We take UTC so an org that spans
 * timezones gets a stable daily bucket regardless of which pod handled
 * the request.
 */
export function dailyPeriod(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Monthly key in UTC, `YYYY-MM`. */
export function monthlyPeriod(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/**
 * Atomically add `delta` to the counter identified by
 * (organizationId, bucket, period). Creates the row if it does not
 * exist. `delta` must be a positive integer — negative deltas would let
 * a caller erase usage silently, which is a billing-trust hole.
 *
 * Swallows errors (logs them) so a transient DB blip during an SMS
 * send never cancels the send itself. Callers get no return value.
 */
export async function incrementUsage(
  organizationId: string,
  bucket: UsageBucket,
  delta: number,
  period: string = dailyPeriod(),
): Promise<void> {
  if (!organizationId) return;
  if (!Number.isFinite(delta) || delta <= 0) return;
  // Clamp to a sane upper bound to defend against caller bugs (e.g. a
  // file-size misunderstanding that passes 1e18 for upload_bytes).
  const amount = Math.min(Math.floor(delta), Number.MAX_SAFE_INTEGER);

  try {
    await prisma.organizationUsage.upsert({
      where: {
        organizationId_bucket_period: {
          organizationId,
          bucket,
          period,
        },
      },
      create: {
        organizationId,
        bucket,
        period,
        count: BigInt(amount),
      },
      update: {
        count: { increment: BigInt(amount) },
      },
    });
  } catch (err) {
    log.warn('usage.increment.failed', {
      organizationId,
      bucket,
      period,
      delta: amount,
      err: err instanceof Error ? err.message : String(err),
    });
  }
}
