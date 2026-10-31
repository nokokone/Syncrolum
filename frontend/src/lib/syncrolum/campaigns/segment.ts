import type { Prisma } from '@prisma/client';

/**
 * Campaign.segment JSON shape (versioned, additive):
 *   {
 *     tags?: string[];              // match contacts whose tags contain ANY of these
 *     stage?: string | string[];    // match contact.stage
 *     hasPhone?: boolean;           // require non-null phone
 *     hasEmail?: boolean;           // require non-null email
 *     createdAfter?: string;        // ISO date — contact.createdAt >= this
 *     createdBefore?: string;       // ISO date — contact.createdAt < this
 *   }
 *
 * Unknown keys are ignored (forward-compatible). An empty / malformed
 * segment matches ALL contacts of the org (minus the channel-forced filter
 * added by the caller, i.e. email: { not: null } for EMAIL campaigns).
 */
export type CampaignSegment = {
  tags?: string[];
  stage?: string | string[];
  hasPhone?: boolean;
  hasEmail?: boolean;
  createdAfter?: string;
  createdBefore?: string;
};

/**
 * Convert the opaque `Campaign.segment` JSON column into a Prisma
 * ContactWhereInput. Caller must still AND with { organizationId } and
 * the channel's required field (email or phone non-null).
 */
export function buildSegmentWhere(raw: unknown): Prisma.ContactWhereInput {
  if (!raw || typeof raw !== 'object') return {};
  const seg = raw as CampaignSegment;
  const where: Prisma.ContactWhereInput = {};

  if (Array.isArray(seg.tags) && seg.tags.length > 0) {
    where.tags = { hasSome: seg.tags.filter((t): t is string => typeof t === 'string') };
  }

  if (typeof seg.stage === 'string') {
    where.stage = seg.stage;
  } else if (Array.isArray(seg.stage) && seg.stage.length > 0) {
    where.stage = { in: seg.stage.filter((s): s is string => typeof s === 'string') };
  }

  if (seg.hasPhone === true) where.phone = { not: null };
  if (seg.hasEmail === true) where.email = { not: null };

  if (typeof seg.createdAfter === 'string') {
    const d = new Date(seg.createdAfter);
    if (!Number.isNaN(d.getTime())) {
      where.createdAt = { ...(where.createdAt as object | undefined), gte: d };
    }
  }
  if (typeof seg.createdBefore === 'string') {
    const d = new Date(seg.createdBefore);
    if (!Number.isNaN(d.getTime())) {
      where.createdAt = { ...(where.createdAt as object | undefined), lt: d };
    }
  }

  return where;
}
