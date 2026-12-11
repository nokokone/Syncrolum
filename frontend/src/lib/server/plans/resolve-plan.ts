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
import type { Prisma } from '@prisma/client';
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
  ownerId: true,
  plan: true,
  kind: true,
  parentOrganizationId: true,
  agencyId: true,
  agencySubscription: { select: { plan: true, status: true } },
} as const;

type OrgPlanRow = {
  id: string;
  ownerId: string;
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

/**
 * Périmètre de quota d'une agence. Les sous-comptes peuvent être rattachés
 * de deux façons (`agencyId` via le module agence, `parentOrganizationId`
 * via /api/syncrolum/sub-accounts) : on compte les deux ensemble, sinon un
 * Starter pourrait en créer 3 par chaque route.
 */
type SubAccountScope = {
  /** Clé de verrou commune aux deux routes : le propriétaire de l'agence. */
  lockKey: string;
  plan: PlanSlug | null;
  where: Prisma.OrganizationWhereInput;
};

function scopeWhere(rootOrgId: string | null, agencyId: string | null) {
  const or: Prisma.OrganizationWhereInput[] = [];
  if (rootOrgId) or.push({ parentOrganizationId: rootOrgId });
  if (agencyId) or.push({ agencyId });
  return { kind: 'SUB_ACCOUNT', OR: or };
}

async function scopeForAgency(agencyId: string): Promise<SubAccountScope> {
  const [root, agency] = await Promise.all([
    findAgencyRootOrg(agencyId),
    prisma.agency.findUnique({ where: { id: agencyId }, select: { ownerId: true } }),
  ]);
  return {
    lockKey: `subaccount-quota:${agency?.ownerId ?? root?.ownerId ?? agencyId}`,
    plan: root ? ownPlan(root) : null,
    where: scopeWhere(root?.id ?? null, agencyId),
  };
}

async function scopeForParent(parentOrganizationId: string): Promise<SubAccountScope> {
  const parent = await prisma.organization.findUnique({
    where: { id: parentOrganizationId },
    select: ORG_PLAN_SELECT,
  });
  const agencyId =
    parent?.agencyId ??
    (parent
      ? ((
          await prisma.agency.findFirst({
            where: { ownerId: parent.ownerId },
            select: { id: true },
          })
        )?.id ?? null)
      : null);
  return {
    lockKey: `subaccount-quota:${parent?.ownerId ?? parentOrganizationId}`,
    plan: parent ? ownPlan(parent) : null,
    where: scopeWhere(parentOrganizationId, agencyId),
  };
}

/**
 * Contrôle du quota et création dans UNE transaction, sous verrou
 * consultatif PostgreSQL par agence : deux créations simultanées (double
 * clic, requêtes parallèles) sont sérialisées, la seconde voit la première
 * et est refusée si le plafond est atteint. Lève `PlanLimitError`.
 */
async function withSubAccountSlot<T>(
  scope: SubAccountScope,
  create: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SELECT pg_advisory_xact_lock(hashtext($1))', scope.lockKey);
    const currentCount = await tx.organization.count({ where: scope.where });
    await assertSubAccountSlot({ plan: scope.plan, currentCount });
    return create(tx);
  });
}

/** Création d'un sous-compte rattaché à une `Agency`, quota compris. */
export async function withAgencySubAccountSlot<T>(
  agencyId: string,
  create: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return withSubAccountSlot(await scopeForAgency(agencyId), create);
}

/** Création d'un sous-compte rattaché à une organisation parente, quota compris. */
export async function withParentSubAccountSlot<T>(
  parentOrganizationId: string,
  create: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return withSubAccountSlot(await scopeForParent(parentOrganizationId), create);
}
