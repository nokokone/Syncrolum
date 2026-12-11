/* =======================================================================
   V30 — Registre centralisé des routes de Syncrolum OS V2.

   Côté landing / pages publiques : on ne frappe PAS directement les
   endpoints /api/auth/* (ils vivent dans le pipeline PROTECTED du
   CLAUDE.md : refresh-token races, bcrypt, CSRF double-submit,
   rate-limits, verify-email flow). Les CTA de la landing redirigent
   vers les pages /login et /signup, qui elles-mêmes consomment ce
   pipeline via le wrapper api() avec CSRF auto-attaché.

   Ce module expose :
   - PUBLIC_ROUTES : routes marketing / légales accessibles sans auth
   - AUTH_ROUTES   : pages d'authentification (login / signup / verify)
   - PLATFORM_ROUTES : routes applicatives post-auth
   - LEGAL_ANCHORS : ancres de la page /legal unifiée
   - buildAuthRedirect(target, { next?, plan? }) : construit une URL
     de login ou signup en conservant les intents de la landing (plan
     tarifaire choisi, destination post-auth souhaitée).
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
export type PricingPlan = 'essentiel' | 'pro';

export interface AuthRedirectOptions {
  /** Route applicative à atteindre une fois l'authentification réussie. */
  next?: string;
  /** Formule tarifaire sélectionnée (conservée pour pré-remplir le checkout). */
  plan?: PricingPlan;
}

/**
 * Construit une URL vers /login ou /signup en conservant les intents
 * (destination post-auth et plan tarifaire). La page cible lit ces
 * query params et les transmet au wrapper api() pour le POST vers
 * /api/auth/{login,signup}.
 *
 * - target "login"  → /login?next=/app
 * - target "signup" → /signup?plan=pro&next=/app/network-marketing
 */
export function buildAuthRedirect(
  target: 'login' | 'signup',
  opts: AuthRedirectOptions = {},
): string {
  const base = target === 'login' ? AUTH_ROUTES.login : AUTH_ROUTES.signup;
  const params = new URLSearchParams();
  if (opts.plan) params.set('plan', opts.plan);
  if (opts.next) params.set('next', opts.next);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

/**
 * Destination post-auth recommandée selon le plan choisi. Un abonné
 * Pro & Leader atterrit directement sur le hub Marketing de Réseau
 * (12 sous-modules), un Essentiel sur le dashboard générique.
 */
export function defaultNextFor(plan?: PricingPlan): string {
  if (plan === 'pro') return PLATFORM_ROUTES.networkMarketing;
  return PLATFORM_ROUTES.dashboard;
}
