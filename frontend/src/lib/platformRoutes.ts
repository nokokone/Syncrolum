/* =======================================================================
   V31 — Registre centralisé Syncrolum OS V2 : routes + plans tarifaires.

   Côté landing / pages publiques : on ne frappe PAS directement les
   endpoints /api/auth/* (pipeline PROTECTED du CLAUDE.md : refresh-token
   races, bcrypt, CSRF double-submit, rate-limit par email, verify-email
   flow). Les CTA de la landing redirigent vers les pages /login et
   /signup, qui elles-mêmes consomment ce pipeline via le wrapper api()
   avec CSRF auto-attaché.

   V31 ajoute :
   - PlanSlug / BillingCycle types
   - PLANS : métadonnées des 3 paliers (Starter, Growth/Leader, Agency)
     avec prix en USD mensuel + annuel
   - buildAuthRedirect accepte billingCycle
   ======================================================================= */

export const PUBLIC_ROUTES = {
  home: '/',
  legal: '/legal',
  about: '/about',
  contact: '/contact',
  features: '/features',
  pricing: '/pricing',
} as const;

export const LEGAL_ANCHORS = {
  cgv: '/legal#cgv',
  privacy: '/legal#confidentialite',
  mentions: '/legal#mentions-legales',
} as const;

export const AUTH_ROUTES = {
  login: '/login',
  signup: '/signup',
  verifyEmail: '/verify-email',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
} as const;

export const PLATFORM_ROUTES = {
  home: '/app',
  dashboard: '/app/dashboard',
  networkMarketing: '/app/network-marketing',
  networkTree: '/app/network-marketing/tree',
  networkCommissions: '/app/network-marketing/commissions',
  networkTools: '/app/network-marketing/tools',
  crm: '/app/crm',
  funnels: '/app/funnels',
  wallet: '/app/wallet',
  withdrawals: '/app/wallet/withdrawals',
  subAccounts: '/app/agency',
  settings: '/app/settings',
} as const;

export type PlatformRoute = (typeof PLATFORM_ROUTES)[keyof typeof PLATFORM_ROUTES];

/* ===== LOCALES SUPPORTÉES ===== */

export type SupportedLocale = 'fr' | 'en' | 'es' | 'de' | 'ar';

export interface LocaleMetadata {
  code: SupportedLocale;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
  flag: string;
}

/**
 * Locales affichées dans le switcher de la landing. Doit rester en
 * phase avec `src/i18n/routing.ts` (routing.locales + defaultLocale).
 */
export const SUPPORTED_LOCALES: readonly LocaleMetadata[] = [
  { code: 'fr', label: 'FR', nativeLabel: 'Français', dir: 'ltr', flag: '🇫🇷' },
  { code: 'en', label: 'EN', nativeLabel: 'English', dir: 'ltr', flag: '🇬🇧' },
  { code: 'es', label: 'ES', nativeLabel: 'Español', dir: 'ltr', flag: '🇪🇸' },
  { code: 'de', label: 'DE', nativeLabel: 'Deutsch', dir: 'ltr', flag: '🇩🇪' },
  { code: 'ar', label: 'AR', nativeLabel: 'العربية', dir: 'rtl', flag: '🇸🇦' },
] as const;

export function getLocaleMeta(code: string): LocaleMetadata {
  const match = SUPPORTED_LOCALES.find((l) => l.code === code);
  return match ?? SUPPORTED_LOCALES[0]!;
}

/* ===== PLANS TARIFAIRES ===== */

export type PlanSlug = 'starter' | 'growth' | 'agency';
export type BillingCycle = 'monthly' | 'annual';

export interface PlanMetadata {
  id: PlanSlug;
  name: string;
  tagline: string;
  target: string;
  monthlyPriceUsd: number;
  annualPriceUsd: number;
  currency: 'USD';
  featured: boolean;
  features: readonly string[];
  comparison: {
    organizations: string;
    crm: string;
    network: string;
    automations: string;
    subAccounts: string;
    support: string;
  };
  defaultNextPath: string;
}

export const PLANS: readonly PlanMetadata[] = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'Démarrez votre activité',
    target: 'Solo-entrepreneurs, nouveaux distributeurs et petites boutiques',
    monthlyPriceUsd: 19,
    annualPriceUsd: 15,
    currency: 'USD',
    featured: false,
    features: [
      '1 organisation (espace principal)',
      'CRM Kanban & suivi des prospects',
      'Tunnels de conversion essentiels',
      'Encaissements Wave / Orange Money / MTN MoMo',
      'Paiements carte (Stripe) & PayPal',
    ],
    comparison: {
      organizations: '1 espace',
      crm: 'Standard',
      network: '—',
      automations: 'Basique',
      subAccounts: '—',
      support: 'Email',
    },
    defaultNextPath: PLATFORM_ROUTES.dashboard,
  },
  {
    id: 'growth',
    name: 'Growth · Leader',
    tagline: 'Dupliquez votre équipe',
    target: 'Leaders MLM actifs, équipes structurées et vendeurs en croissance',
    monthlyPriceUsd: 49,
    annualPriceUsd: 39,
    currency: 'USD',
    featured: true,
    features: [
      'Module Marketing de Réseau complet (12 sous-modules)',
      "Duplication d'équipe & Share Funnels",
      'Simulateur de rangs & commissions',
      'Automatisations de relance & scripts',
      'Portefeuille & suivi des retraits',
    ],
    comparison: {
      organizations: '1 espace',
      crm: 'Avancé',
      network: '✓ Complet (12 modules)',
      automations: '✓ Avancées',
      subAccounts: '—',
      support: 'Email prioritaire',
    },
    defaultNextPath: PLATFORM_ROUTES.networkMarketing,
  },
  {
    id: 'agency',
    name: 'Agency · Scale',
    tagline: 'Pilotez plusieurs équipes',
    target: 'Agences, top leaders multi-équipes et organisations multi-comptes',
    monthlyPriceUsd: 99,
    annualPriceUsd: 79,
    currency: 'USD',
    featured: false,
    features: [
      'Architecture multi-tenant complète',
      'Sous-comptes cloisonnés illimités',
      'Rôles & permissions avancés',
      'Quotas & volumes étendus',
      'Support prioritaire & accompagnement dédié',
    ],
    comparison: {
      organizations: 'Illimité',
      crm: 'Avancé',
      network: '✓ Complet',
      automations: '✓ Avancées',
      subAccounts: '✓ Illimités',
      support: 'Dédié + onboarding',
    },
    defaultNextPath: PLATFORM_ROUTES.subAccounts,
  },
] as const;

export function getPlan(slug: PlanSlug): PlanMetadata {
  const plan = PLANS.find((p) => p.id === slug);
  if (!plan) {
    throw new Error(`Unknown plan slug: ${slug}`);
  }
  return plan;
}

export function planPrice(slug: PlanSlug, cycle: BillingCycle): number {
  const plan = getPlan(slug);
  return cycle === 'annual' ? plan.annualPriceUsd : plan.monthlyPriceUsd;
}

/** Économie annuelle vs 12 mois au tarif mensuel (ex: 20 %). */
export function annualSavingsPct(slug: PlanSlug): number {
  const plan = getPlan(slug);
  const monthlyOverYear = plan.monthlyPriceUsd * 12;
  const annualTotal = plan.annualPriceUsd * 12;
  if (monthlyOverYear === 0) return 0;
  return Math.round(((monthlyOverYear - annualTotal) / monthlyOverYear) * 100);
}

/* ===== REDIRECTS AUTH ===== */

export interface AuthRedirectOptions {
  /** Route applicative à atteindre après l'authentification. */
  next?: string;
  /** Formule tarifaire sélectionnée. */
  plan?: PlanSlug;
  /** Cycle de facturation sélectionné. */
  billingCycle?: BillingCycle;
}

/**
 * Construit une URL vers /login ou /signup en conservant les intents
 * (plan, cycle de facturation, destination post-auth). La page cible
 * lit ces query params et les transmet au wrapper api() pour POST vers
 * /api/auth/{login,signup}.
 *
 * Exemples :
 *   buildAuthRedirect('login')
 *     → /login
 *   buildAuthRedirect('signup', { plan: 'growth', billingCycle: 'annual' })
 *     → /signup?plan=growth&billing=annual&next=/app/network-marketing
 */
export function buildAuthRedirect(
  target: 'login' | 'signup',
  opts: AuthRedirectOptions = {},
): string {
  const base = target === 'login' ? AUTH_ROUTES.login : AUTH_ROUTES.signup;
  const params = new URLSearchParams();
  if (opts.plan) params.set('plan', opts.plan);
  if (opts.billingCycle) params.set('billing', opts.billingCycle);
  const next = opts.next ?? (opts.plan ? getPlan(opts.plan).defaultNextPath : undefined);
  if (next) params.set('next', next);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

/** @deprecated Utilisez `getPlan(slug).defaultNextPath` directement. */
export function defaultNextFor(plan?: PlanSlug): string {
  if (!plan) return PLATFORM_ROUTES.dashboard;
  return getPlan(plan).defaultNextPath;
}
