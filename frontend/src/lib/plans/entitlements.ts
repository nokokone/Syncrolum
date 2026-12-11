/**
 * V42 — Matrice d'entitlements des plans Syncrolum.
 *
 * SOURCE UNIQUE DE VÉRITÉ pour les droits que chaque plan accorde à un
 * locataire (Organization). L'héritage est cumulatif et obligatoire :
 *
 *   Starter  ⊂  Unlimited / Growth  ⊂  Scale / SaaS Pro
 *
 * Un locataire qui souscrit à Growth hérite impérativement de TOUT
 * Starter + les capacités propres à Growth. Un locataire qui souscrit
 * à Scale hérite de TOUT Growth (donc Starter inclus) + les capacités
 * propres à Scale.
 *
 * ──────────────────────────────────────────────────────────────────
 * USAGE :
 *   import { hasCapability, getEffectiveCapabilities, PLAN_CAPABILITIES }
 *     from '@/lib/plans/entitlements';
 *
 *   // Guard route : refuser 403 si le plan ne couvre pas la capacité
 *   if (!hasCapability(org.plan, 'CAN_CUSTOM_DOMAIN')) {
 *     return NextResponse.json(
 *       { error: 'PLAN_REQUIRED', required: 'growth' },
 *       { status: 403 }
 *     );
 *   }
 *
 *   // Résoudre toutes les capacités effectives d'un plan (pour UI)
 *   const caps = getEffectiveCapabilities('growth');
 *   // => Set { 'CAN_CAPTURE_LEADS', 'CAN_NURTURE_CLOSE', ..., 'CAN_USE_API', ... }
 *
 * ──────────────────────────────────────────────────────────────────
 * MAPPING UI ↔ DB :
 *   Les slugs UI ('starter' | 'growth' | 'agency') sont la source
 *   canonique ; la DB stocke en UPPERCASE ('STARTER' | 'GROWTH' |
 *   'AGENCY' + un legacy 'ENTERPRISE' non exposé en UI V1).
 *   normalizePlanSlug() traduit dans les deux sens en toute sécurité.
 *
 * CÂBLAGE :
 *   - Webhook Stripe (app/api/webhooks/stripe/route.ts) : synchronise
 *     `Organization.plan` et le quota de sous-comptes à chaque création,
 *     mise à jour ou résiliation d'abonnement.
 *   - Onboarding (lib/server/onboarding/service.ts) : l'organisation
 *     principale démarre sur le plan choisi à l'inscription.
 *   - lib/server/plans/resolve-plan.ts : palier effectif (un sous-compte
 *     hérite du palier de son agence) et quota de sous-comptes.
 *   - lib/server/middleware/require-capability.ts : 403 PLAN_REQUIRED
 *     sur les routes sensibles (domaines, API, refacturation).
 *   - Pas encore câblé : le provisioning automatique des locataires
 *     (CAN_AUTO_PROVISION_TENANTS) n'a pas de mécanisme dans le code.
 */
import type { PlanSlug } from '@/lib/platformRoutes';

/* ──────── 1. Énumération des capacités ───────── */

/**
 * Catalogue des capacités accordées par un plan. Une capacité
 * représente un DROIT d'usage (feature flag métier), pas une limite
 * numérique (celles-ci restent dans `PlanMetadata.comparison`).
 */
export type Capability =
  // ── Starter ─────────────────────────────────────
  | 'CAN_CAPTURE_LEADS'
  | 'CAN_NURTURE_CLOSE'
  | 'CAN_ONLINE_BOOKING'
  | 'CAN_USE_PIPELINES'
  | 'CAN_SOCIAL_CALENDAR'
  | 'CAN_BUILD_WEBSITES'
  | 'CAN_UNLIMITED_CONTACTS'
  | 'CAN_UNLIMITED_USERS'
  | 'CAN_UP_TO_3_SUBACCOUNTS'
  | 'CAN_MOBILE_MONEY_CHECKOUT'
  // ── Growth (ajoute à Starter) ───────────────────
  | 'CAN_USE_API'
  | 'CAN_EXTENDED_INTEGRATIONS'
  | 'CAN_UNLIMITED_SUBACCOUNTS'
  | 'CAN_CUSTOM_DOMAIN'
  | 'CAN_BRANDING_CUSTOMIZATION'
  | 'CAN_NETWORK_MODULE'
  // ── Scale / SaaS Pro (ajoute à Growth) ──────────
  | 'CAN_AUTO_PROVISION_TENANTS'
  | 'CAN_REBILL_SUBACCOUNTS'
  | 'CAN_REBILL_AI_CONVERSATION'
  | 'CAN_TENANT_ISOLATED_ROLES'
  | 'CAN_MULTI_TENANT_REPORTING';

/* ──────── 2. Capacités PROPRES à chaque palier ───────── */

/**
 * Capacités ajoutées PAR CE PALIER par rapport au palier inférieur.
 * L'union se fait dans `getEffectiveCapabilities` ; ne JAMAIS dupliquer
 * ici les capacités déjà accordées par un palier inférieur, sinon
 * l'audit "ce que chaque palier apporte" devient faux.
 */
export const PLAN_OWN_CAPABILITIES: Record<PlanSlug, readonly Capability[]> = {
  starter: [
    'CAN_CAPTURE_LEADS',
    'CAN_NURTURE_CLOSE',
    'CAN_ONLINE_BOOKING',
    'CAN_USE_PIPELINES',
    'CAN_SOCIAL_CALENDAR',
    'CAN_BUILD_WEBSITES',
    'CAN_UNLIMITED_CONTACTS',
    'CAN_UNLIMITED_USERS',
    'CAN_UP_TO_3_SUBACCOUNTS',
    'CAN_MOBILE_MONEY_CHECKOUT',
  ],
  growth: [
    'CAN_USE_API',
    'CAN_EXTENDED_INTEGRATIONS',
    'CAN_UNLIMITED_SUBACCOUNTS',
    'CAN_CUSTOM_DOMAIN',
    'CAN_BRANDING_CUSTOMIZATION',
    'CAN_NETWORK_MODULE',
  ],
  agency: [
    'CAN_AUTO_PROVISION_TENANTS',
    'CAN_REBILL_SUBACCOUNTS',
    'CAN_REBILL_AI_CONVERSATION',
    'CAN_TENANT_ISOLATED_ROLES',
    'CAN_MULTI_TENANT_REPORTING',
  ],
} as const;

/* ──────── 3. Chaîne d'héritage ───────── */

/**
 * Ordre canonique des paliers, du socle au plus élevé. L'index
 * détermine l'héritage : un palier hérite de TOUS les paliers
 * d'index inférieur.
 */
export const PLAN_RANK: readonly PlanSlug[] = ['starter', 'growth', 'agency'] as const;

/**
 * Parent direct dans la chaîne d'héritage. `null` pour le socle.
 * Un futur palier ENTERPRISE n'aurait qu'à ajouter une entrée.
 */
export const PLAN_PARENT: Record<PlanSlug, PlanSlug | null> = {
  starter: null,
  growth: 'starter',
  agency: 'growth',
};

/* ──────── 4. Résolution effective (cumulative) ───────── */

/**
 * Renvoie l'ensemble COMPLET des capacités effectives d'un plan,
 * capacités héritées des paliers inférieurs incluses. L'héritage est
 * cumulatif et obligatoire : impossible d'omettre une capacité du
 * socle en souscrivant à un palier supérieur.
 */
export function getEffectiveCapabilities(plan: PlanSlug): ReadonlySet<Capability> {
  const effective = new Set<Capability>();
  let current: PlanSlug | null = plan;
  while (current !== null) {
    for (const cap of PLAN_OWN_CAPABILITIES[current]) {
      effective.add(cap);
    }
    current = PLAN_PARENT[current];
  }
  return effective;
}

/**
 * Pré-calcul des capacités effectives — lu par les routes au runtime
 * sans re-calculer à chaque appel. Immutable.
 */
export const PLAN_CAPABILITIES: Record<PlanSlug, ReadonlySet<Capability>> = {
  starter: getEffectiveCapabilities('starter'),
  growth: getEffectiveCapabilities('growth'),
  agency: getEffectiveCapabilities('agency'),
};

/**
 * Vérifie si un plan donne accès à une capacité, en tenant compte de
 * l'héritage cumulatif. À appeler dans les guards d'API avant une
 * opération soumise à un plan.
 */
export function hasCapability(plan: PlanSlug, capability: Capability): boolean {
  return PLAN_CAPABILITIES[plan].has(capability);
}

/**
 * Renvoie le palier MINIMAL qui accorde une capacité. Utile pour
 * répondre "PLAN_REQUIRED: growth" à l'UI qui fait le upsell.
 * Renvoie `null` si aucune palier n'accorde cette capacité (ne
 * devrait pas arriver pour une Capability bien formée).
 */
export function minPlanForCapability(capability: Capability): PlanSlug | null {
  for (const plan of PLAN_RANK) {
    if (hasCapability(plan, capability)) return plan;
  }
  return null;
}

/* ──────── 5. Compatibilité DB (upper-case) ───────── */

/**
 * La colonne `Organization.plan` en DB est en UPPERCASE
 * ('STARTER' | 'GROWTH' | 'AGENCY' | 'ENTERPRISE'). Les slugs UI
 * (PlanSlug) sont en lowercase. Cette fonction normalise en toute
 * sécurité ; 'ENTERPRISE' (legacy DB, pas exposé en UI V1) est mappé
 * sur 'agency' qui est le palier le plus élevé actuellement défini.
 */
export function normalizePlanSlug(dbPlan: string): PlanSlug {
  switch (dbPlan.toUpperCase()) {
    case 'STARTER':
      return 'starter';
    case 'GROWTH':
      return 'growth';
    case 'AGENCY':
    case 'ENTERPRISE':
      return 'agency';
    default:
      return 'starter';
  }
}

/**
 * Format DB (UPPERCASE) d'un slug UI. Utilisé lors d'une souscription
 * ou d'un upgrade pour écrire `organization.plan` en respectant
 * l'enum string de Prisma.
 */
export function toDbPlan(plan: PlanSlug): 'STARTER' | 'GROWTH' | 'AGENCY' {
  switch (plan) {
    case 'starter':
      return 'STARTER';
    case 'growth':
      return 'GROWTH';
    case 'agency':
      return 'AGENCY';
  }
}

/**
 * Hiérarchie ordonnée — compare 2 plans pour l'upgrade/downgrade.
 * `compareRank(a, b) > 0` ⇔ a est plus élevé que b.
 */
export function compareRank(a: PlanSlug, b: PlanSlug): number {
  return PLAN_RANK.indexOf(a) - PLAN_RANK.indexOf(b);
}

/**
 * Renvoie `true` si `candidatePlan` donne au moins tous les droits de
 * `minimumPlan`. Utile pour "plan requis = growth" : un locataire
 * agency satisfait la condition par héritage.
 */
export function isAtLeast(candidatePlan: PlanSlug, minimumPlan: PlanSlug): boolean {
  return compareRank(candidatePlan, minimumPlan) >= 0;
}

/* ──────── 6. Limites dérivées de la matrice ───────── */

/**
 * Plafond de sous-comptes du palier Starter. Il porte la capacité
 * `CAN_UP_TO_3_SUBACCOUNTS` : le chiffre vit ici, une seule fois.
 */
export const STARTER_SUBACCOUNT_LIMIT = 3;

/**
 * Valeur sentinelle « illimité » pour les colonnes Int de la DB
 * (ex. `AgencySubscription.subAccountQuota`), déjà utilisée par la
 * facturation agence avant la matrice.
 */
export const UNLIMITED_QUOTA = 999_999;

/**
 * Nombre maximal de sous-comptes qu'un plan autorise, dérivé des
 * capacités effectives (héritage inclus). `null` = illimité.
 */
export function subAccountLimitFor(plan: PlanSlug): number | null {
  if (hasCapability(plan, 'CAN_UNLIMITED_SUBACCOUNTS')) return null;
  if (hasCapability(plan, 'CAN_UP_TO_3_SUBACCOUNTS')) return STARTER_SUBACCOUNT_LIMIT;
  return 0;
}

/** Même limite, au format Int de la DB (illimité = `UNLIMITED_QUOTA`). */
export function subAccountQuotaFor(plan: PlanSlug): number {
  return subAccountLimitFor(plan) ?? UNLIMITED_QUOTA;
}

/* ──────── 7. Traduction des autres vocabulaires de plan ───────── */

/**
 * Facturation agence Stripe (`AgencySubscription.plan`) → palier de la
 * matrice. Les trois offres Stripe sont rangées dans le même ordre que
 * la grille publique : la 3e (« Unlimited », facturation à l'usage)
 * correspond à Scale / SaaS Pro, qui porte la refacturation.
 */
export function planFromAgencyBillingSlug(slug: string | null | undefined): PlanSlug | null {
  switch ((slug ?? '').toUpperCase()) {
    case 'AGENCY_STARTER':
      return 'starter';
    case 'AGENCY_GROWTH':
      return 'growth';
    case 'AGENCY_UNLIMITED':
      return 'agency';
    default:
      return null;
  }
}

/**
 * Choix fait à l'inscription (`OnboardingProfile.selectedPlan` :
 * STARTER | UNLIMITED | PRO) → palier de la matrice.
 * UNLIMITED = « Unlimited / Growth », PRO = « Scale / SaaS Pro ».
 */
export function planFromSignupChoice(choice: string | null | undefined): PlanSlug {
  switch ((choice ?? '').toUpperCase()) {
    case 'UNLIMITED':
    case 'GROWTH':
      return 'growth';
    case 'PRO':
    case 'AGENCY':
    case 'SCALE':
      return 'agency';
    default:
      return 'starter';
  }
}

/**
 * Statuts d'abonnement qui donnent encore droit au palier payé.
 * PAST_DUE garde les droits pendant la relance de paiement ;
 * CANCELLED les retire.
 */
export const PLAN_GRANTING_STATUSES: ReadonlySet<string> = new Set([
  'TRIALING',
  'ACTIVE',
  'PAST_DUE',
]);

/** Renvoie le palier le plus élevé parmi ceux fournis (Starter par défaut). */
export function highestPlan(...plans: ReadonlyArray<PlanSlug | null | undefined>): PlanSlug {
  let best: PlanSlug = 'starter';
  for (const p of plans) {
    if (p && compareRank(p, best) > 0) best = p;
  }
  return best;
}
