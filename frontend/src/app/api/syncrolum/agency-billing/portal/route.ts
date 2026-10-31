// POST /api/syncrolum/agency-billing/portal
// Create a Stripe Billing Portal session so the agency owner can manage
// their subscription (change plan, update card, download invoices, cancel).
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { createPortalSession, stripeConfigured } from '@/lib/syncrolum/billing/stripe-client';

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    if (!stripeConfigured()) return jsonError('STRIPE_NOT_CONFIGURED', 503);

    const sub = await prisma.agencySubscription.findUnique({
      where: { organizationId: auth.organizationId },
      select: { stripeCustomerId: true },
    });
    if (!sub?.stripeCustomerId) return jsonError('NO_CUSTOMER', 400);

    const base = process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin;
    const result = await createPortalSession({
      customerId: sub.stripeCustomerId,
      returnUrl: `${base.replace(/\/+$/, '')}/app/agency-billing`,
    });
    if (!result.ok) {
      return NextResponse.json({ error: 'STRIPE_ERROR', message: result.error }, { status: 502 });
    }
    return NextResponse.json({ ok: true, url: result.url });
  });
}
