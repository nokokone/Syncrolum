// POST /api/syncrolum/agency-billing/checkout
// Create a Stripe Checkout session for the chosen agency plan. Returns the
// hosted-checkout URL that the client redirects to.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import {
  AGENCY_PLANS,
  createCheckoutSession,
  stripeConfigured,
} from '@/lib/syncrolum/billing/stripe-client';

const BodySchema = z.object({
  plan: z.enum(['AGENCY_STARTER', 'AGENCY_GROWTH', 'AGENCY_UNLIMITED']),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    if (!stripeConfigured()) return jsonError('STRIPE_NOT_CONFIGURED', 503);

    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const planDef = AGENCY_PLANS.find((p) => p.slug === parsed.data.plan);
    if (!planDef) return jsonError('UNKNOWN_PLAN', 400);
    const priceId = process.env[planDef.priceEnvVar];
    if (!priceId) return jsonError('PRICE_NOT_CONFIGURED', 503);

    // Preserve the Stripe customer when the agency already has a subscription
    // (upgrade/downgrade flow). Also pull their email for a smoother Checkout.
    const sub = await prisma.agencySubscription.findUnique({
      where: { organizationId: auth.organizationId },
    });
    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { email: true },
    });
    const base = process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin;
    const result = await createCheckoutSession({
      priceId,
      organizationId: auth.organizationId,
      customerId: sub?.stripeCustomerId ?? null,
      customerEmail: user?.email ?? null,
      successUrl: `${base.replace(/\/+$/, '')}/app/agency-billing?checkout=success`,
      cancelUrl: `${base.replace(/\/+$/, '')}/app/agency-billing?checkout=cancel`,
      trialDays: sub ? 0 : 14, // 14-day trial on first-time signup only
    });
    if (!result.ok) {
      return NextResponse.json({ error: 'STRIPE_ERROR', message: result.error }, { status: 502 });
    }
    return NextResponse.json({ ok: true, url: result.url });
  });
}
