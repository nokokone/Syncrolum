import type { Prisma } from '@prisma/client';

/**
 * Convention: an Order carries `metadata.affiliateSlug` (string) when the
 * buyer arrived via an affiliate's `?a=<slug>` URL. The checkout endpoint
 * (frontend/src/app/api/orders/*) is expected to persist that slug into
 * Order.metadata. The webhook then uses this helper to create the matching
 * AffiliateCommission on PAID, and to cancel it on REFUNDED.
 *
 * All helpers are idempotent — second webhook delivery for the same order
 * will NOT double-credit (we key the commission row by `reference = orderId`).
 */

type OrderLike = {
  id: string;
  organizationId?: string | null;
  amount: number;
  currency: string;
  metadata: unknown;
};

function readSlug(metadata: unknown): string | null {
  if (!metadata || typeof metadata !== 'object') return null;
  const slug = (metadata as Record<string, unknown>).affiliateSlug;
  return typeof slug === 'string' && slug.trim() ? slug.trim() : null;
}

/**
 * On a PAID order carrying metadata.affiliateSlug, create (idempotently) an
 * AffiliateCommission in PENDING status. Caller MUST pass the current tx
 * client so the write commits atomically with the Order status change.
 *
 * No-ops when:
 *   - the order has no affiliateSlug
 *   - no Affiliate row matches that slug (within the same org)
 *   - a commission for this orderId already exists (idempotency)
 */
export async function creditAffiliateOnPaid(
  tx: Prisma.TransactionClient,
  order: OrderLike,
): Promise<{ created: boolean; commissionId?: string }> {
  const slug = readSlug(order.metadata);
  if (!slug) return { created: false };

  // Order has no explicit organizationId column (starter template), so we
  // resolve the Affiliate by slug alone — slug is globally unique by schema.
  const affiliate = await tx.affiliate.findUnique({ where: { slug } });
  if (!affiliate || !affiliate.isActive) return { created: false };

  // Idempotency: skip if we already recorded a commission for this order.
  const existing = await tx.affiliateCommission.findFirst({
    where: { affiliateId: affiliate.id, reference: order.id },
    select: { id: true },
  });
  if (existing) return { created: false, commissionId: existing.id };

  const amountCents = Math.floor((order.amount * affiliate.commissionRate) / 100);
  const commission = await tx.affiliateCommission.create({
    data: {
      organizationId: affiliate.organizationId,
      affiliateId: affiliate.id,
      description: `Commission on order ${order.id}`,
      amountCents,
      currency: order.currency,
      status: 'PENDING',
      reference: order.id,
    },
    select: { id: true },
  });

  // Keep the affiliate's totals in sync.
  await tx.affiliate.update({
    where: { id: affiliate.id },
    data: {
      totalConversions: { increment: 1 },
      totalEarnedCents: { increment: amountCents },
    },
  });

  return { created: true, commissionId: commission.id };
}

/**
 * On a REFUNDED order, cancel the matching PENDING/APPROVED commission.
 * Paid-out commissions (status=PAID) are kept — a refund after payout is
 * a human-review case, not auto-reversible.
 */
export async function cancelAffiliateOnRefund(
  tx: Prisma.TransactionClient,
  order: OrderLike,
): Promise<{ cancelled: boolean }> {
  const slug = readSlug(order.metadata);
  if (!slug) return { cancelled: false };

  const affiliate = await tx.affiliate.findUnique({ where: { slug } });
  if (!affiliate) return { cancelled: false };

  const commission = await tx.affiliateCommission.findFirst({
    where: {
      affiliateId: affiliate.id,
      reference: order.id,
      status: { in: ['PENDING', 'APPROVED'] },
    },
    select: { id: true, amountCents: true },
  });
  if (!commission) return { cancelled: false };

  await tx.affiliateCommission.update({
    where: { id: commission.id },
    data: { status: 'CANCELLED' },
  });
  await tx.affiliate.update({
    where: { id: affiliate.id },
    data: {
      totalConversions: { decrement: 1 },
      totalEarnedCents: { decrement: commission.amountCents },
    },
  });
  return { cancelled: true };
}
