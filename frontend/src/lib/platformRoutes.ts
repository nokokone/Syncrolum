/* =======================================================================
   V31 — Registre centralisé Syncrolum : routes + plans tarifaires.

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
  // V35 surface All-in-One (cohabite avec les modules /app/* existants).
  appDashboard: '/app/os',
  appCrm: '/app/os/crm',
  appFunnels: '/app/os/funnels',
  appWallet: '/app/os/wallet',
  appNetworkMarketing: '/app/os/network',
  appSubAccounts: '/app/os/sub-accounts',
} as const;

export type PlatformRoute = (typeof PLATFORM_ROUTES)[keyof typeof PLATFORM_ROUTES];

/* ===== LOCALES SUPPORTÉES ===== */

export type SupportedLocale = 'fr' | 'en' | 'es' | 'de' | 'ar';

export interface LocaleMetadata {
  code: SupportedLocale;
  label: string;
  /** Alias historique conservé pour les composants /app/os (V35). */
  shortLabel: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
  flag: string;
}

/**
 * Locales affichées dans le switcher de la landing. Doit rester en
 * phase avec `src/i18n/routing.ts` (routing.locales + defaultLocale).
 */
export const SUPPORTED_LOCALES: readonly LocaleMetadata[] = [
  { code: 'fr', label: 'FR', shortLabel: 'FR', nativeLabel: 'Français', dir: 'ltr', flag: '🇫🇷' },
  { code: 'en', label: 'EN', shortLabel: 'EN', nativeLabel: 'English', dir: 'ltr', flag: '🇬🇧' },
  { code: 'es', label: 'ES', shortLabel: 'ES', nativeLabel: 'Español', dir: 'ltr', flag: '🇪🇸' },
  { code: 'de', label: 'DE', shortLabel: 'DE', nativeLabel: 'Deutsch', dir: 'ltr', flag: '🇩🇪' },
  { code: 'ar', label: 'AR', shortLabel: 'AR', nativeLabel: 'العربية', dir: 'rtl', flag: '🇸🇦' },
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
  /**
   * Ligne d'héritage affichée en tête de liste (Growth/Scale),
   * ex. "Tout le plan Starter + les autres avantages". Absente
   * sur Starter qui est le socle.
   */
  includesPrevious?: string;
}

export const PLANS: readonly PlanMetadata[] = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'Démarrez votre All-in-One',
    target: 'Entrepreneurs, boutiques, prestataires et premiers espaces de travail',
    monthlyPriceUsd: 29,
    annualPriceUsd: 23,
    currency: 'USD',
    featured: false,
    features: [
      'Capture de leads & formulaires illimités',
      'Nurture & Close : convertir les leads en clients',
      'Réservation en ligne, pipelines, calendrier social',
      'Création de pages & sites web intégrée',
      'Contacts & utilisateurs illimités',
      'Jusqu’à 3 sous-comptes / espaces',
      'Wave / Orange Money / MTN MoMo + Stripe & PayPal',
    ],
    comparison: {
      organizations: '1 + 3 sous-comptes',
      crm: 'Standard',
      network: '—',
      automations: 'Basique',
      subAccounts: 'Jusqu’à 3',
      support: 'Email',
    },
    defaultNextPath: PLATFORM_ROUTES.dashboard,
  },
  {
    id: 'growth',
    name: 'Unlimited · Growth',
    tagline: 'Toute la plateforme',
    target: 'Équipes commerciales, leaders et activités en forte croissance',
    monthlyPriceUsd: 69,
    annualPriceUsd: 55,
    currency: 'USD',
    featured: true,
    includesPrevious: 'Tout le plan Starter + les autres avantages',
    features: [
      'Accès API & intégrations étendues',
      'Sous-comptes illimités',
      'Domaines personnalisés',
      'Personnalisation avancée de l’espace (branding)',
      'Module Réseau complet (rangs, simulateur, duplication)',
    ],
    comparison: {
      organizations: '1 + sous-comptes illimités',
      crm: 'Avancé',
      network: '✓ Complet',
      automations: '✓ Avancées',
      subAccounts: 'Illimités',
      support: 'Email prioritaire',
    },
    defaultNextPath: PLATFORM_ROUTES.networkMarketing,
  },
  {
    id: 'agency',
    name: 'Scale · SaaS Pro',
    tagline: 'Pilotez une agence',
    target: 'Agences, organisations multi-équipes et gestion multi-comptes',
    monthlyPriceUsd: 129,
    annualPriceUsd: 103,
    currency: 'USD',
    featured: false,
    includesPrevious: 'Tout le plan Unlimited / Growth + les autres avantages',
    features: [
      'Création automatisée de sous-comptes locataires',
      'Refacturation activée avec balisage dédié',
      'Refacturation sur les modules IA / conversation',
      'Rôles & permissions cloisonnés par locataire',
      'Reporting multi-espaces & support prioritaire',
    ],
    comparison: {
      organizations: 'Illimité',
      crm: 'Avancé',
      network: '✓ Complet',
      automations: '✓ Avancées',
      subAccounts: '✓ Cloisonnés',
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

/* ──────── Libellés de plans traduits (FR par défaut) ───────── */

/**
 * Texte d'un plan affiché sur la grille tarifaire : la ligne d'héritage
 * cumulatif (« Tout le plan … + les autres avantages ») et les avantages.
 */
export interface LocalizedPlanCopy {
  includesPrevious?: string;
  features: readonly string[];
}

/**
 * Traductions EN / ES / DE / AR. Le français n'est PAS recopié ici : il
 * vient de `PLANS` (source unique). L'ordre des avantages suit `PLANS`.
 */
const PLAN_COPY_TRANSLATIONS: Record<
  Exclude<SupportedLocale, 'fr'>,
  Record<PlanSlug, LocalizedPlanCopy>
> = {
  en: {
    starter: {
      features: [
        'Lead capture & unlimited forms',
        'Nurture & Close: turn leads into customers',
        'Online booking, pipelines, social calendar',
        'Built-in page & website builder',
        'Unlimited contacts & users',
        'Up to 3 sub-accounts / workspaces',
        'Wave / Orange Money / MTN MoMo + Stripe & PayPal',
      ],
    },
    growth: {
      includesPrevious: 'Everything in Starter + the other benefits',
      features: [
        'API access & extended integrations',
        'Unlimited sub-accounts',
        'Custom domains',
        'Advanced workspace customization (branding)',
        'Full Network module (ranks, simulator, duplication)',
      ],
    },
    agency: {
      includesPrevious: 'Everything in Unlimited / Growth + the other benefits',
      features: [
        'Automated tenant sub-account creation',
        'Rebilling enabled with dedicated markup',
        'Rebilling on AI / conversation modules',
        'Roles & permissions isolated per tenant',
        'Multi-workspace reporting & priority support',
      ],
    },
  },
  es: {
    starter: {
      features: [
        'Captación de leads y formularios ilimitados',
        'Nurture & Close: convertir leads en clientes',
        'Reservas en línea, pipelines, calendario social',
        'Creador de páginas y sitios web integrado',
        'Contactos y usuarios ilimitados',
        'Hasta 3 subcuentas / espacios',
        'Wave / Orange Money / MTN MoMo + Stripe y PayPal',
      ],
    },
    growth: {
      includesPrevious: 'Todo el plan Starter + las demás ventajas',
      features: [
        'Acceso API e integraciones ampliadas',
        'Subcuentas ilimitadas',
        'Dominios personalizados',
        'Personalización avanzada del espacio (branding)',
        'Módulo Red completo (rangos, simulador, duplicación)',
      ],
    },
    agency: {
      includesPrevious: 'Todo el plan Unlimited / Growth + las demás ventajas',
      features: [
        'Creación automatizada de subcuentas de clientes',
        'Refacturación activada con margen dedicado',
        'Refacturación de los módulos de IA / conversación',
        'Roles y permisos aislados por cliente',
        'Informes multiespacio y soporte prioritario',
      ],
    },
  },
  de: {
    starter: {
      features: [
        'Lead-Erfassung & unbegrenzte Formulare',
        'Nurture & Close: Leads in Kunden verwandeln',
        'Online-Buchung, Pipelines, Social-Media-Kalender',
        'Integrierter Seiten- & Website-Builder',
        'Unbegrenzte Kontakte & Nutzer',
        'Bis zu 3 Unterkonten / Arbeitsbereiche',
        'Wave / Orange Money / MTN MoMo + Stripe & PayPal',
      ],
    },
    growth: {
      includesPrevious: 'Der gesamte Starter-Plan + die weiteren Vorteile',
      features: [
        'API-Zugang & erweiterte Integrationen',
        'Unbegrenzte Unterkonten',
        'Eigene Domains',
        'Erweiterte Anpassung des Arbeitsbereichs (Branding)',
        'Vollständiges Netzwerk-Modul (Ränge, Simulator, Duplizierung)',
      ],
    },
    agency: {
      includesPrevious: 'Der gesamte Unlimited-/Growth-Plan + die weiteren Vorteile',
      features: [
        'Automatisierte Anlage von Mandanten-Unterkonten',
        'Weiterberechnung mit eigenem Aufschlag',
        'Weiterberechnung der KI-/Konversationsmodule',
        'Rollen & Berechtigungen je Mandant getrennt',
        'Bereichsübergreifendes Reporting & Priority-Support',
      ],
    },
  },
  ar: {
    starter: {
      features: [
        'التقاط العملاء المحتملين ونماذج غير محدودة',
        'المتابعة والإغلاق: تحويل العملاء المحتملين إلى عملاء',
        'الحجز عبر الإنترنت ومسارات المبيعات وتقويم التواصل الاجتماعي',
        'منشئ صفحات ومواقع ويب مدمج',
        'جهات اتصال ومستخدمون بلا حدود',
        'حتى 3 حسابات فرعية / مساحات عمل',
        'Wave / Orange Money / MTN MoMo + Stripe و PayPal',
      ],
    },
    growth: {
      includesPrevious: 'كل باقة Starter + المزايا الأخرى',
      features: [
        'الوصول إلى API وتكاملات موسّعة',
        'حسابات فرعية غير محدودة',
        'نطاقات مخصّصة',
        'تخصيص متقدّم لمساحة العمل (الهوية البصرية)',
        'وحدة الشبكة الكاملة (الرتب، المحاكي، المضاعفة)',
      ],
    },
    agency: {
      includesPrevious: 'كل باقة Unlimited / Growth + المزايا الأخرى',
      features: [
        'إنشاء تلقائي للحسابات الفرعية للمستأجرين',
        'إعادة الفوترة مفعّلة مع هامش مخصّص',
        'إعادة فوترة وحدات الذكاء الاصطناعي / المحادثة',
        'أدوار وصلاحيات معزولة لكل مستأجر',
        'تقارير متعددة المساحات ودعم ذو أولوية',
      ],
    },
  },
};

/**
 * Ligne d'héritage + avantages d'un plan dans la langue demandée.
 * FR (défaut) = texte de `PLANS`. Langue inconnue → FR.
 */
export function getLocalizedPlanCopy(slug: PlanSlug, locale: SupportedLocale): LocalizedPlanCopy {
  if (locale !== 'fr') {
    const translated = PLAN_COPY_TRANSLATIONS[locale]?.[slug];
    if (translated) return translated;
  }
  const plan = getPlan(slug);
  return plan.includesPrevious
    ? { includesPrevious: plan.includesPrevious, features: plan.features }
    : { features: plan.features };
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

/* ===== V35 — Helpers surface /app/os ===== */

/**
 * Alias de PLANS avec les champs `monthlyUsd`/`annualUsd` attendus par
 * le shell `AppWorkspaceShell` (nommage aligné sur PRICING_TIERS côté
 * landing). Pas de duplication de données : lecture dérivée de PLANS.
 */
export interface PricingTierMeta {
  id: PlanSlug;
  name: string;
  monthlyUsd: number;
  annualUsd: number;
  featured: boolean;
}

export const PRICING_TIERS: readonly PricingTierMeta[] = PLANS.map((plan) => ({
  id: plan.id,
  name: plan.name,
  monthlyUsd: plan.monthlyPriceUsd,
  annualUsd: plan.annualPriceUsd,
  featured: plan.featured,
}));

export interface PlatformTargetOptions {
  /** Chemin cible (ex: `/app/os/crm`). */
  nextPath: string;
  plan?: PlanSlug;
  billingCycle?: BillingCycle;
  locale?: SupportedLocale;
}

/**
 * Construit une URL `/app/os/*` en conservant les intents utilisateurs
 * (plan, cycle, langue) via query-string. Utilisé par le shell V35
 * pour que la navigation inter-modules préserve le contexte.
 *
 * Exemple : buildPlatformTargetUrl({ nextPath: '/app/os/crm', plan: 'growth', billingCycle: 'annual', locale: 'fr' })
 *        → '/app/os/crm?plan=growth&billing=annual&lang=fr'
 */
export function buildPlatformTargetUrl(opts: PlatformTargetOptions): string {
  const params = new URLSearchParams();
  if (opts.plan) params.set('plan', opts.plan);
  if (opts.billingCycle) params.set('billing', opts.billingCycle);
  if (opts.locale) params.set('lang', opts.locale);
  const qs = params.toString();
  return qs ? `${opts.nextPath}?${qs}` : opts.nextPath;
}
