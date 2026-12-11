/**
 * Résolution du palier effectif d'une organisation, côté serveur.
 *
 * La matrice (`@/lib/plans/entitlements`) dit ce que chaque palier
 * donne. Ce module dit QUEL palier une organisation détient, en
 * lisant les deux endroits où un plan est enregistré :
 *   - `Organization.plan` (STARTER | GROWTH | AGENCY | ENTERPRISE),
 *     posé à l'inscription puis synchronisé par le webhook Stripe ;
 *   - `AgencySubscription.plan` (AGENCY_STARTER | AGENCY_GROWTH |
 *     AGENCY_UNLIMITED), tant que l'abonnement n'est pas CANCELLED.
 * On garde le plus élevé des deux, pour qu'un client déjà abonné ne
 * perde aucun droit si la colonne `Organization.plan` n'a pas encore
 * été synchronisée.
 *
 * Un SOUS-COMPTE hérite du palier de son agence (organisation parente
 * ou organisation PRIMARY de la même agence) : c'est l'agence qui paie.
 */
import 'server-only';
import { prisma } from '@/lib/server/prisma';
import {
  type Capability,
  highestPlan,
  minPlanForCapability,
  normalizePlanSlug,
  planFromAgencyBillingSlug,
  PLAN_GRANTING_STATUSES,
  subAccountLimitFor,
} from '@/lib/plans/entitlements';
import type { PlanSlug } from '@/lib/platformRoutes';

const ORG_PLAN_SELECT = {
  id: true,
  plan: true,
  kind: true,
  parentOrganizationId: true,
  agencyId: true,
  agencySubscription: { select: { plan: true, status: true } },
} as const;

type OrgPlanRow = {
  id: string;
  plan: string;
  kind: string;
  parentOrganizationId: string | null;
  agencyId: string | null;
  agencySubscription: { plan: string; status: string } | null;
};

/** Palier détenu par une ligne Organization, sans regarder l'agence. */
function ownPlan(org: OrgPlanRow): PlanSlug {
  const sub = org.agencySubscription;
  const fromBilling =
    sub && PLAN_GRANTING_STATUSES.has(sub.status) ? planFromAgencyBillingSlug(sub.plan) : null;
  return highestPlan(normalizePlanSlug(org.plan), fromBilling);
}

async function findAgencyRootOrg(agencyId: string): Promise<OrgPlanRow | null> {
  const root = await prisma.organization.findFirst({
    where: { agencyId, kind: 'PRIMARY' },
    orderBy: { createdAt: 'asc' },
    select: ORG_PLAN_SELECT,
  });
  if (root) return root;
  // Agence sans organisation PRIMARY rattachée : on prend la première
  // organisation PRIMARY de son propriétaire.
  const agency = await prisma.agency.findUnique({
    where: { id: agencyId },
    select: { ownerId: true },
  });
  if (!agency) return null;
  return prisma.organization.findFirst({
    where: { ownerId: agency.ownerId, kind: 'PRIMARY' },
    orderBy: { createdAt: 'asc' },
    select: ORG_PLAN_SELECT,
  });
}

/**
 * Palier effectif d'une organisation (héritage d'agence inclus).
 * `null` si l'organisation n'existe pas.
 */
export async function resolveOrganizationPlan(organizationId: string): Promise<PlanSlug | null> {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: ORG_PLAN_SELECT,
  });
  if (!org) return null;

  const plans: PlanSlug[] = [ownPlan(org)];
  if (org.kind === 'SUB_ACCOUNT') {
    let parent: OrgPlanRow | null = null;
    if (org.parentOrganizationId) {
      parent = await prisma.organization.findUnique({
        where: { id: org.parentOrganizationId },
        select: ORG_PLAN_SELECT,
      });
    } else if (org.agencyId) {
      parent = await findAgencyRootOrg(org.agencyId);
    }
    if (parent) plans.push(ownPlan(parent));
  }
  return highestPlan(...plans);
}

/** Palier effectif d'une agence (celui de son organisation principale). */
export async function resolveAgencyPlan(agencyId: string): Promise<PlanSlug | null> {
  const root = await findAgencyRootOrg(agencyId);
  return root ? ownPlan(root) : null;
}

/**
 * Erreur levée quand une action dépasse ce que le plan autorise.
 * Les routes la traduisent en 403 `PLAN_REQUIRED`.
 */
export class PlanLimitError extends Error {
  readonly code = 'PLAN_REQUIRED';
  constructor(
    readonly capability: Capability,
    readonly currentPlan: PlanSlug | null,
    readonly reason: string,
    readonly limit: number | null = null,
  ) {
    super('PLAN_REQUIRED');
    this.name = 'PlanLimitError';
  }

  get requiredPlan(): PlanSlug {
    return minPlanForCapability(this.capability) ?? 'growth';
  }

  toJSON() {
    return {
      error: 'PLAN_REQUIRED',
      capability: this.capability,
      currentPlan: this.currentPlan,
      requiredPlan: this.requiredPlan,
      reason: this.reason,
      ...(this.limit !== null ? { limit: this.limit } : {}),
    };
  }
}

/**
 * Vérifie qu'une agence peut encore créer un sous-compte d'après la
 * matrice : Starter = jusqu'à 3, Growth et Scale = illimité.
 * Lève `PlanLimitError` sinon.
 */
export async function assertSubAccountSlot(input: {
  plan: PlanSlug | null;
  currentCount: number;
}): Promise<void> {
  const plan = input.plan ?? 'starter';
  const limit = subAccountLimitFor(plan);
  if (limit !== null && input.currentCount >= limit) {
    throw new PlanLimitError(
      'CAN_UNLIMITED_SUBACCOUNTS',
      input.plan,
      'SUBACCOUNT_LIMIT_REACHED',
      limit,
    );
  }
}

/** Contrôle du quota pour les sous-comptes rattachés à une `Agency`. */
export async function assertAgencySubAccountSlot(agencyId: string): Promise<void> {
  const [plan, currentCount] = await Promise.all([
    resolveAgencyPlan(agencyId),
    prisma.organization.count({ where: { agencyId, kind: 'SUB_ACCOUNT' } }),
  ]);
  await assertSubAccountSlot({ plan, currentCount });
}

/** Contrôle du quota pour les sous-comptes rattachés à une organisation parente. */
export async function assertParentSubAccountSlot(parentOrganizationId: string): Promise<void> {
  const [plan, currentCount] = await Promise.all([
    resolveOrganizationPlan(parentOrganizationId),
    prisma.organization.count({ where: { parentOrganizationId, kind: 'SUB_ACCOUNT' } }),
  ]);
  await assertSubAccountSlot({ plan, currentCount });
}
