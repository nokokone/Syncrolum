// POST /api/syncrolum/agency-billing/checkout
// Create a Stripe Checkout session or redirect to Billing Portal if already active.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import {
  AGENCY_PLANS,
  createCheckoutSession,
  createPortalSession,
  planFromPriceId,
  stripeConfigured,
} from '@/lib/syncrolum/billing/stripe-client';
import { PLAN_GRANTING_STATUSES } from '@/lib/plans/entitlements';

/** Abonnement encore vivant chez Stripe : on renvoie au portail, jamais un 2e checkout. */
const PORTAL_STATUSES: ReadonlySet<string> = new Set([...PLAN_GRANTING_STATUSES, 'UNPAID']);

const BodySchema = z
  .object({
    plan: z.enum(['AGENCY_STARTER', 'AGENCY_GROWTH', 'AGENCY_UNLIMITED']).optional(),
    priceId: z.string().optional(),
  })
  .refine((data) => !!data.plan || !!data.priceId, {
    message: 'Either plan or priceId must be provided',
  });

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    if (!stripeConfigured()) return jsonError('STRIPE_NOT_CONFIGURED', 503);

    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    let priceId = parsed.data.priceId;
    // N'accepte qu'un prix d'abonnement agence configuré côté serveur : un
    // prix arbitraire venu du navigateur n'a pas à ouvrir un checkout.
    if (priceId && !planFromPriceId(priceId)) return jsonError('UNKNOWN_PRICE', 400);
    if (!priceId && parsed.data.plan) {
      const planDef = AGENCY_PLANS.find((p) => p.slug === parsed.data.plan);
      if (!planDef) return jsonError('UNKNOWN_PLAN', 400);
      priceId = process.env[planDef.priceEnvVar];
    }
    if (!priceId) return jsonError('PRICE_NOT_CONFIGURED', 503);

    // 1. Récupération de l'abonnement actuel de l'organisation primaire
    const agencySub = await prisma.agencySubscription.findUnique({
      where: { organizationId: auth.organizationId },
    });

    const base = process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin;
    const returnUrl = `${base.replace(/\/+$/, '')}/app/agency-billing`;

    // 2. CORRECTION P-04 : Si un abonnement Stripe existe et n'est pas
    // résilié (essai, actif, en retard ou impayé) -> Redirection Portail
    // Client. Empêche la création d'un second abonnement facturé en
    // parallèle, dont la résiliation de l'ancien ferait ensuite perdre ses
    // droits au client. Un abonnement UNPAID se régularise dans le portail.
    if (
      agencySub?.stripeSubscriptionId &&
      PORTAL_STATUSES.has(agencySub.status) &&
      agencySub.stripeCustomerId
    ) {
      const portalResult = await createPortalSession({
        customerId: agencySub.stripeCustomerId,
        returnUrl,
      });

      if (!portalResult.ok) {
        return NextResponse.json(
          { error: 'STRIPE_ERROR', message: portalResult.error },
          { status: 502 },
        );
      }

      return NextResponse.json({ ok: true, url: portalResult.url });
    }

    // 3. Sinon (Nouveau client ou abonnement inactif) : Création classique du Checkout
    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { email: true },
    });

    const result = await createCheckoutSession({
      priceId,
      organizationId: auth.organizationId,
      customerId: agencySub?.stripeCustomerId ?? null,
      customerEmail: user?.email ?? null,
      successUrl: `${returnUrl}?checkout=success`,
      cancelUrl: `${returnUrl}?checkout=cancel`,
      trialDays: agencySub ? 0 : 14, // 14 jours d'essai uniquement lors de la 1ère inscription
    });

    if (!result.ok) {
      return NextResponse.json({ error: 'STRIPE_ERROR', message: result.error }, { status: 502 });
    }

    return NextResponse.json({ ok: true, url: result.url });
  });
}
