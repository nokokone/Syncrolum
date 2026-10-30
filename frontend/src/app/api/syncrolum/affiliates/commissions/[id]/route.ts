// PATCH /api/syncrolum/affiliates/commissions/[id] - approve / mark paid / cancel
// DELETE /api/syncrolum/affiliates/commissions/[id]
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const PatchBody = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'PAID', 'CANCELLED']),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const row = await prisma.affiliateCommission.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: {
        id: true,
        status: true,
        affiliateId: true,
        amountCents: true,
      },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    const newStatus = parsed.data.status;

    const updated = await prisma.$transaction(async (tx) => {
      const c = await tx.affiliateCommission.update({
        where: { id },
        data: {
          status: newStatus,
          approvedAt: newStatus === 'APPROVED' || newStatus === 'PAID' ? new Date() : null,
          paidAt: newStatus === 'PAID' ? new Date() : null,
        },
      });
      // Update affiliate aggregates: moving to PAID adds to totalPaid.
      if (row.status !== 'PAID' && newStatus === 'PAID') {
        await tx.affiliate.update({
          where: { id: row.affiliateId },
          data: { totalPaidCents: { increment: row.amountCents } },
        });
      }
      // Reversing a PAID: subtract from totalPaid.
      if (row.status === 'PAID' && newStatus !== 'PAID') {
        await tx.affiliate.update({
          where: { id: row.affiliateId },
          data: { totalPaidCents: { decrement: row.amountCents } },
        });
      }
      // Moving to CANCELLED: deduct from totalEarned.
      if (row.status !== 'CANCELLED' && newStatus === 'CANCELLED') {
        await tx.affiliate.update({
          where: { id: row.affiliateId },
          data: {
            totalEarnedCents: { decrement: row.amountCents },
            totalConversions: { decrement: 1 },
          },
        });
      }
      return c;
    });
    return NextResponse.json({ ok: true, commission: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const row = await prisma.affiliateCommission.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: {
        id: true,
        status: true,
        affiliateId: true,
        amountCents: true,
      },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    await prisma.$transaction(async (tx) => {
      await tx.affiliateCommission.delete({ where: { id } });
      if (row.status !== 'CANCELLED') {
        await tx.affiliate.update({
          where: { id: row.affiliateId },
          data: {
            totalEarnedCents: { decrement: row.amountCents },
            totalConversions: { decrement: 1 },
            ...(row.status === 'PAID' ? { totalPaidCents: { decrement: row.amountCents } } : {}),
          },
        });
      }
    });
    return NextResponse.json({ ok: true });
  });
}
