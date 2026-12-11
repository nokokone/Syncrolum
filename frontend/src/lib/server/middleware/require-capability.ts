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
import type { PlanSlug } from '@/lib/platformRoutes';
import {
  PlanLimitError,
  resolveAgencyPlan,
  resolveOrganizationPlan,
} from '@/lib/server/plans/resolve-plan';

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

/** Réponse 403 commune à tous les contrôles de plan. */
export function planRequiredResponse(
  capability: Capability,
  currentPlan: PlanSlug | null,
  reason?: string,
): NextResponse {
  return NextResponse.json(
    {
      error: 'PLAN_REQUIRED',
      capability,
      currentPlan,
      requiredPlan: minPlanForCapability(capability) ?? 'growth',
      ...(reason ? { reason } : {}),
    },
    { status: 403 },
  );
}

/** Traduit une `PlanLimitError` en réponse 403, sinon renvoie `null`. */
export function planLimitErrorResponse(err: unknown): NextResponse | null {
  if (err instanceof PlanLimitError) {
    return NextResponse.json(err.toJSON(), { status: 403 });
  }
  return null;
}

/**
 * Contrôle de capacité sur l'organisation ACTIVE de la requête (celle
 * que renvoie `requireUserAndOrg`), quel que soit le rôle du membre.
 * Un sous-compte hérite du palier de son agence.
 */
export async function requireOrgCapability(
  organizationId: string,
  capability: Capability,
): Promise<CapabilityGateContext | NextResponse> {
  const planSlug = await resolveOrganizationPlan(organizationId);
  if (!planSlug) {
    return planRequiredResponse(capability, null, 'NO_ORGANIZATION');
  }
  if (!hasCapability(planSlug, capability)) {
    return planRequiredResponse(capability, planSlug);
  }
  return { organizationId, planSlug };
}

/** Contrôle de capacité sur le palier d'une agence (routes /agency/*). */
export async function requireAgencyCapability(
  agencyId: string,
  capability: Capability,
): Promise<{ agencyId: string; planSlug: PlanSlug } | NextResponse> {
  const planSlug = await resolveAgencyPlan(agencyId);
  if (!planSlug || !hasCapability(planSlug, capability)) {
    return planRequiredResponse(capability, planSlug, planSlug ? undefined : 'NO_ORGANIZATION');
  }
  return { agencyId, planSlug };
}
