// ADMIN-ORDER-CANCEL — POST /api/admin/orders/[id]/cancel
//
// SUPERADMIN-only manual Order cancel. Race-safe via conditional
// updateMany (same pattern as orders/expire.ts cron):
//
//   updateMany({ where: { id, status: 'PENDING' }, data: { status: 'CANCELLED' } })
//
// Returns { count }. Count=0 means another actor (webhook, cron) transitioned
// the row out of PENDING between our GET and our UPDATE — we report
// ORDER_NOT_CANCELLABLE (409) rather than silently overwriting PAID→CANCELLED.
//
// Audit metadata shape (per RESEARCH.md "AdminAction metadata shapes"):
//   action: 'order.cancel'
//   metadata: { orderId, amount, currency, provider, reason, previousStatus }
//
// NOTE: this route does NOT call any provider cancel API (Stripe
// `payment_intent.cancel`, PayPal `/v2/checkout/orders/:id`). Doing so is
// provider-specific + Order.providerChargeId may already be a terminal
// capture id by the time an admin cancels. Instead, the subsequent webhook
// (if the provider later finalizes payment) will see status=CANCELLED and
// log a reconciliation warning via the factory's dedup path. Provider-side
// cancel is a V2 concern tracked separately.
export const runtime = 'nodejs';

import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { verifyCsrf } from '@/lib/server/auth';
import { requireSuperadmin } from '@/lib/server/middleware';
import { prisma } from '@/lib/server/prisma';
import { logAdminAction } from '@/lib/server/admin/audit';
import { enforceAdminRateLimit } from '@/lib/server/middleware/rate-limit-by-userid';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';

const Body = z.object({
  reason: z.string().min(1).max(500),
});

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const reqCtx = makeRequestContext(req.headers);
  return withRequestContext(reqCtx, async () => {
    const csrfFail = verifyCsrf(req);
    if (csrfFail) return csrfFail;

    const auth = await requireSuperadmin();
    if (auth instanceof NextResponse) return auth;

    const limited = await enforceAdminRateLimit(auth.admin.id);
    if (limited) return limited;

    const { id } = await ctx.params;
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', message: 'Invalid request body' },
        { status: 400 },
      );
    }

    // Phase 1 — snapshot the order for audit metadata (+ existence check).
    const order = await prisma.order.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        amount: true,
        currency: true,
        status: true,
        provider: true,
        providerChargeId: true,
      },
    });
    if (!order) {
      return NextResponse.json(
        { error: 'ORDER_NOT_FOUND', message: 'Order not found.' },
        { status: 404 },
      );
    }
    if (order.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'ORDER_NOT_CANCELLABLE', message: 'Order is not in a cancellable state.' },
        { status: 409 },
      );
    }

    // Phase 2 — atomic conditional update inside a tx WITH audit row.
    // updateMany returns `{ count }`; count=0 means someone else transitioned
    // the row out of PENDING after our Phase 1 read.
    const cancelled = await prisma.$transaction(async (tx) => {
      const result = await tx.order.updateMany({
        where: { id, status: 'PENDING' },
        data: { status: 'CANCELLED' },
      });
      if (result.count === 0) {
        return { ok: false as const };
      }

      await logAdminAction(tx, {
        actorId: auth.admin.id,
        action: 'order.cancel',
        targetType: 'Order',
        targetId: id,
        metadata: {
          orderId: id,
          amount: order.amount,
          currency: order.currency,
          provider: order.provider,
          providerChargeId: order.providerChargeId,
          reason: parsed.data.reason,
          previousStatus: 'PENDING',
        },
      });

      const updated = await tx.order.findUnique({
        where: { id },
        select: {
          id: true,
          userId: true,
          amount: true,
          currency: true,
          status: true,
          provider: true,
          providerChargeId: true,
          createdAt: true,
          expiresAt: true,
        },
      });
      return { ok: true as const, order: updated };
    });

    if (!cancelled.ok) {
      return NextResponse.json(
        { error: 'ORDER_NOT_CANCELLABLE', message: 'Order is not in a cancellable state.' },
        { status: 409 },
      );
    }
    return NextResponse.json({ order: cancelled.order }, { status: 200 });
  });
}
