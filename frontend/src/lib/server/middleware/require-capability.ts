/**
 * V42 — Middleware HOF qui refuse l'accès si l'organisation de
 * l'utilisateur ne couvre pas la capacité requise, en tenant compte
 * de l'héritage cumulatif des plans Syncrolum.
 *
 * Usage dans une route :
 *   export async function POST(req: NextRequest) {
 *     const auth = await requireAuth(req);
 *     if (auth instanceof NextResponse) return auth;
 *
 *     const gate = await requireCapability(auth.userId, 'CAN_CUSTOM_DOMAIN');
 *     if (gate instanceof NextResponse) return gate; // 403 PLAN_REQUIRED
 *
 *     // ... logic
 *   }
 *
 * Réponse 403 structurée : `{ error: 'PLAN_REQUIRED', capability,
 * requiredPlan }` — le frontend switch sur `ApiError.code` pour
 * afficher un upsell vers la bonne page tarifaire.
 */
import 'server-only';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import {
  type Capability,
  hasCapability,
  minPlanForCapability,
  normalizePlanSlug,
} from '@/lib/plans/entitlements';

export interface CapabilityGateContext {
  organizationId: string;
  planSlug: 'starter' | 'growth' | 'agency';
}

/**
 * Vérifie que la première org dont `userId` est OWNER (= l'org
 * principale de son locataire) a un plan qui couvre `capability`.
 *
 * Renvoie `CapabilityGateContext` en succès, ou un `NextResponse`
 * 403 PLAN_REQUIRED à retourner directement depuis la route.
 */
export async function requireCapability(
  userId: string,
  capability: Capability,
): Promise<CapabilityGateContext | NextResponse> {
  const membership = await prisma.organizationMember.findFirst({
    where: { userId, role: 'OWNER' },
    select: {
      organizationId: true,
      organization: { select: { plan: true } },
    },
    orderBy: { createdAt: 'asc' },
  });

  if (!membership?.organization) {
    return NextResponse.json(
      {
        error: 'PLAN_REQUIRED',
        capability,
        requiredPlan: minPlanForCapability(capability) ?? 'growth',
        reason: 'NO_ORGANIZATION',
      },
      { status: 403 },
    );
  }

  const planSlug = normalizePlanSlug(membership.organization.plan);
  if (!hasCapability(planSlug, capability)) {
    return NextResponse.json(
      {
        error: 'PLAN_REQUIRED',
        capability,
        currentPlan: planSlug,
        requiredPlan: minPlanForCapability(capability) ?? 'growth',
      },
      { status: 403 },
    );
  }

  return {
    organizationId: membership.organizationId,
    planSlug,
  };
}
