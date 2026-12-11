'use client';

/* =======================================================================
   V35 — Shell All-in-One `/app/os/*`.

   Nouveau workspace (cohabite avec les modules `/app/*` existants) qui
   présente une vue unifiée des 5 briques Business & Growth OS :
     - Tableau de bord (overview)
     - CRM & pipelines
     - Tunnels & modèles clonables
     - Portefeuille & paiements USD (Wave / OM / MTN / Stripe / PayPal)
     - Module Réseau & duplication
     - Sous-comptes cloisonnés (OWNER / ADMIN / MEMBER)

   State piloté par la query-string (?plan=&billing=&lang=) pour que la
   navigation inter-modules préserve les intents utilisateurs. Pas de
   fetch côté client ici — c'est une vitrine data-structurée qui sert
   de squelette aux modules réels à venir.
   ======================================================================= */

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Copy,
  CreditCard,
  Filter,
  Globe,
  Layers,
  LayoutDashboard,
  Network,
  Plus,
  Search,
  Users,
  Wallet,
} from 'lucide-react';
import {
  type BillingCycle,
  buildPlatformTargetUrl,
  PLATFORM_ROUTES,
  PRICING_TIERS,
  type PlanSlug,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from '@/lib/platformRoutes';

export type AppModuleId = 'overview' | 'crm' | 'funnels' | 'wallet' | 'network' | 'sub-accounts';

interface AppCopy {
  allInOneBadge: string;
  backHome: string;
  upgradeCta: string;
  planLabel: string;
  billingMonthly: string;
  billingAnnual: string;
  searchPlaceholder: string;
  currencyUnit: string;
  kpis: {
    revenue30d: string;
    activeLeads: string;
    conversionRate: string;
    activeSubAccounts: string;
  };
  modules: Record<
    AppModuleId,
    {
      navLabel: string;
      title: string;
      subtitle: string;
      primaryAction: string;
    }
  >;
}

const APP_I18N: Record<SupportedLocale, AppCopy> = {
  fr: {
    allInOneBadge: 'OS ALL-IN-ONE · USD ($)',
    backHome: 'Accueil',
    upgradeCta: 'Changer de formule',
    planLabel: 'Formule active',
    billingMonthly: 'Mensuel',
    billingAnnual: 'Annuel (-20%)',
    searchPlaceholder: 'Rechercher un contact, tunnel, transaction ou sous-compte...',
    currencyUnit: 'USD',
    kpis: {
      revenue30d: 'Encaissements (30j)',
      activeLeads: 'Opportunités CRM',
      conversionRate: 'Taux de conversion',
      activeSubAccounts: 'Sous-comptes & Réseau',
    },
    modules: {
      overview: {
        navLabel: 'Tableau de bord',
        title: 'Vue d’ensemble All-in-One',
        subtitle:
          'Pilotez votre CRM, vos tunnels clonables, vos sous-comptes, votre module réseau et vos paiements Mobile Money / cartes en USD ($).',
        primaryAction: 'Créer une opportunité',
      },
      crm: {
        navLabel: 'CRM & Pipelines',
        title: 'CRM & Pipelines Commerciaux',
        subtitle:
          'Suivez chaque prospect de la capture à l’encaissement avec des étapes claires et des actions de relance.',
        primaryAction: 'Ajouter un contact',
      },
      funnels: {
        navLabel: 'Tunnels & Modèles',
        title: 'Tunnels de Vente & Modèles Clonables',
        subtitle:
          'Déployez des parcours de capture, pages de vente et Share Funnels prêts à dupliquer pour vos équipes ou clients.',
        primaryAction: 'Cloner un modèle',
      },
      wallet: {
        navLabel: 'Portefeuille & Paiements',
        title: 'Portefeuille Unifié & Passerelles (USD)',
        subtitle:
          'Encaissez via Wave, Orange Money, MTN MoMo, Stripe et PayPal avec suivi des soldes et demandes de retrait en USD ($).',
        primaryAction: 'Initier un retrait',
      },
      network: {
        navLabel: 'Module Réseau',
        title: 'Module Réseau, Duplication & Paliers',
        subtitle:
          'Activez la duplication d’équipe, le suivi des paliers et la simulation de croissance intégrée à votre espace All-in-One.',
        primaryAction: 'Simuler la duplication',
      },
      'sub-accounts': {
        navLabel: 'Sous-comptes & Équipes',
        title: 'Sous-comptes Cloisonnés & Rôles',
        subtitle:
          'Structurez vos espaces clients ou départements (OWNER, ADMIN, MEMBER) avec cloisonnement multi-tenant.',
        primaryAction: 'Nouveau sous-compte',
      },
    },
  },
  en: {
    allInOneBadge: 'ALL-IN-ONE OS · USD ($)',
    backHome: 'Home',
    upgradeCta: 'Change plan',
    planLabel: 'Active plan',
    billingMonthly: 'Monthly',
    billingAnnual: 'Annual (~20% off)',
    searchPlaceholder: 'Search contact, funnel, transaction, or sub-account...',
    currencyUnit: 'USD',
    kpis: {
      revenue30d: 'Collected (30d)',
      activeLeads: 'CRM Opportunities',
      conversionRate: 'Conversion Rate',
      activeSubAccounts: 'Sub-accounts & Network',
    },
    modules: {
      overview: {
        navLabel: 'Dashboard',
        title: 'All-in-One Command Overview',
        subtitle:
          'Manage CRM, clonable funnels, sub-accounts, network tools, and Mobile Money / card checkouts in USD ($).',
        primaryAction: 'New opportunity',
      },
      crm: {
        navLabel: 'CRM & Pipelines',
        title: 'CRM & Sales Pipelines',
        subtitle:
          'Track every lead from opt-in to checkout with structured stages and follow-up actions.',
        primaryAction: 'Add contact',
      },
      funnels: {
        navLabel: 'Funnels & Templates',
        title: 'Sales Funnels & Clonable Templates',
        subtitle:
          'Deploy capture flows, offer pages, and Share Funnels ready to duplicate across sub-accounts or teams.',
        primaryAction: 'Clone template',
      },
      wallet: {
        navLabel: 'Wallet & Payments',
        title: 'Unified Wallet & Gateways (USD)',
        subtitle:
          'Collect via Wave, Orange Money, MTN MoMo, Stripe, and PayPal with USD ($) balances and payout tracking.',
        primaryAction: 'Request payout',
      },
      network: {
        navLabel: 'Network Module',
        title: 'Network Module, Duplication & Tiers',
        subtitle:
          'Run team duplication, tier tracking, and growth simulations inside your All-in-One workspace.',
        primaryAction: 'Simulate duplication',
      },
      'sub-accounts': {
        navLabel: 'Sub-accounts & Teams',
        title: 'Isolated Sub-accounts & Roles',
        subtitle:
          'Organize client or team workspaces (OWNER, ADMIN, MEMBER) with multi-tenant data isolation.',
        primaryAction: 'New sub-account',
      },
    },
  },
  es: {
    allInOneBadge: 'OS ALL-IN-ONE · USD ($)',
    backHome: 'Inicio',
    upgradeCta: 'Cambiar plan',
    planLabel: 'Plan activo',
    billingMonthly: 'Mensual',
    billingAnnual: 'Anual (~20% dto.)',
    searchPlaceholder: 'Buscar contacto, embudo, transacción o subcuenta...',
    currencyUnit: 'USD',
    kpis: {
      revenue30d: 'Cobrado (30d)',
      activeLeads: 'Oportunidades CRM',
      conversionRate: 'Tasa de conversión',
      activeSubAccounts: 'Subcuentas y Red',
    },
    modules: {
      overview: {
        navLabel: 'Panel',
        title: 'Vista General All-in-One',
        subtitle:
          'Coordina CRM, embudos clonables, subcuentas, módulo de red y cobros Mobile Money / tarjeta en USD ($).',
        primaryAction: 'Crear oportunidad',
      },
      crm: {
        navLabel: 'CRM y Pipelines',
        title: 'CRM y Pipelines Comerciales',
        subtitle:
          'Sigue cada prospecto desde la captación hasta el cobro con etapas claras y seguimiento.',
        primaryAction: 'Añadir contacto',
      },
      funnels: {
        navLabel: 'Embudos y Plantillas',
        title: 'Embudos de Venta y Plantillas Clonables',
        subtitle:
          'Despliega flujos de captación y Share Funnels listos para duplicar en subcuentas o equipos.',
        primaryAction: 'Clonar plantilla',
      },
      wallet: {
        navLabel: 'Billetera y Pagos',
        title: 'Billetera Unificada y Pasarelas (USD)',
        subtitle:
          'Cobra con Wave, Orange Money, MTN MoMo, Stripe y PayPal con control de saldos y retiros en USD ($).',
        primaryAction: 'Solicitar retiro',
      },
      network: {
        navLabel: 'Módulo de Red',
        title: 'Módulo de Red, Duplicación y Niveles',
        subtitle:
          'Gestiona la duplicación de equipo, niveles y simulaciones dentro de tu espacio All-in-One.',
        primaryAction: 'Simular duplicación',
      },
      'sub-accounts': {
        navLabel: 'Subcuentas y Equipos',
        title: 'Subcuentas Aisladas y Roles',
        subtitle:
          'Estructura espacios de clientes o áreas (OWNER, ADMIN, MEMBER) con aislamiento multi-tenant.',
        primaryAction: 'Nueva subcuenta',
      },
    },
  },
  de: {
    allInOneBadge: 'ALL-IN-ONE-OS · USD ($)',
    backHome: 'Startseite',
    upgradeCta: 'Paket wechseln',
    planLabel: 'Aktives Paket',
    billingMonthly: 'Monatlich',
    billingAnnual: 'Jährlich (~20% Rabatt)',
    searchPlaceholder: 'Kontakt, Funnel, Zahlung oder Subkonto suchen...',
    currencyUnit: 'USD',
    kpis: {
      revenue30d: 'Umsatz (30T)',
      activeLeads: 'CRM-Chancen',
      conversionRate: 'Konversionsrate',
      activeSubAccounts: 'Subkonten & Netzwerk',
    },
    modules: {
      overview: {
        navLabel: 'Dashboard',
        title: 'All-in-One-Gesamtübersicht',
        subtitle:
          'Steuern Sie CRM, klonbare Funnels, Subkonten, Netzwerk-Modul sowie Mobile Money / Karten in USD ($).',
        primaryAction: 'Chance anlegen',
      },
      crm: {
        navLabel: 'CRM & Pipelines',
        title: 'CRM & Vertriebspipelines',
        subtitle:
          'Verfolgen Sie Leads vom Erstkontakt bis zum Abschluss mit klaren Phasen und Follow-ups.',
        primaryAction: 'Kontakt hinzufügen',
      },
      funnels: {
        navLabel: 'Funnels & Vorlagen',
        title: 'Sales-Funnels & Klonbare Vorlagen',
        subtitle:
          'Starten Sie Funnel-Vorlagen und Share Funnels zum schnellen Duplizieren für Teams oder Kunden.',
        primaryAction: 'Vorlage klonen',
      },
      wallet: {
        navLabel: 'Wallet & Zahlungen',
        title: 'Einheitliches Wallet & Gateways (USD)',
        subtitle:
          'Zahlungen über Wave, Orange Money, MTN MoMo, Stripe und PayPal mit USD ($)-Saldo und Auszahlungen.',
        primaryAction: 'Auszahlung starten',
      },
      network: {
        navLabel: 'Netzwerk-Modul',
        title: 'Netzwerk-Modul, Duplikation & Stufen',
        subtitle:
          'Nutzen Sie Team-Duplikation, Stufenübersicht und Simulationen direkt im All-in-One-Workspace.',
        primaryAction: 'Duplikation simulieren',
      },
      'sub-accounts': {
        navLabel: 'Subkonten & Teams',
        title: 'Getrennte Subkonten & Rollen',
        subtitle:
          'Verwalten Sie Kunden- oder Team-Bereiche (OWNER, ADMIN, MEMBER) mit Multi-Tenant-Trennung.',
        primaryAction: 'Neues Subkonto',
      },
    },
  },
  ar: {
    allInOneBadge: 'نظام ALL-IN-ONE · USD ($)',
    backHome: 'الرئيسية',
    upgradeCta: 'تغيير الباقة',
    planLabel: 'الباقة النشطة',
    billingMonthly: 'شهري',
    billingAnnual: 'سنوي (خصم ~20%)',
    searchPlaceholder: 'ابحث عن جهة اتصال أو مسار أو معاملة أو حساب فرعي...',
    currencyUnit: 'USD',
    kpis: {
      revenue30d: 'المحصل (30 يوماً)',
      activeLeads: 'فرص CRM',
      conversionRate: 'معدل التحويل',
      activeSubAccounts: 'الحسابات الفرعية والشبكة',
    },
    modules: {
      overview: {
        navLabel: 'لوحة التحكم',
        title: 'نظرة عامة All-in-One',
        subtitle:
          'أدِر CRM والمسارات القابلة للنسخ والحسابات الفرعية ووحدة الشبكات ومدفوعات Mobile Money والبطاقات بالدولار ($).',
        primaryAction: 'إضافة فرصة',
      },
      crm: {
        navLabel: 'CRM والمسارات',
        title: 'CRM وخطوط المبيعات',
        subtitle: 'تابع كل عميل محتمل من الالتقاط حتى الدفع عبر مراحل واضحة وإجراءات متابعة.',
        primaryAction: 'إضافة جهة اتصال',
      },
      funnels: {
        navLabel: 'المسارات والقوالب',
        title: 'مسارات البيع والقوالب القابلة للنسخ',
        subtitle: 'انشر صفحات الالتقاط وShare Funnels الجاهزة للنسخ عبر الحسابات الفرعية أو الفرق.',
        primaryAction: 'نسخ قالب',
      },
      wallet: {
        navLabel: 'المحفظة والمدفوعات',
        title: 'محفظة موحدة وبوابات دفع (USD)',
        subtitle:
          'استقبل المدفوعات عبر Wave وOrange Money وMTN MoMo وStripe وPayPal مع تتبع الأرصدة والسحوبات بالدولار ($).',
        primaryAction: 'طلب سحب',
      },
      network: {
        navLabel: 'وحدة الشبكة',
        title: 'وحدة الشبكة والمضاعفة والمستويات',
        subtitle: 'فعّل مضاعفة الفريق وتتبع المستويات والمحاكاة ضمن مساحة All-in-One الموحدة.',
        primaryAction: 'محاكاة المضاعفة',
      },
      'sub-accounts': {
        navLabel: 'الحسابات الفرعية والفرق',
        title: 'حسابات فرعية معزولة وصلاحيات',
        subtitle: 'نظّم مساحات العملاء أو الفرق (OWNER وADMIN وMEMBER) بعزل كامل متعدد المستأجرين.',
        primaryAction: 'حساب فرعي جديد',
      },
    },
  },
};

const CRM_STAGES = [
  {
    stage: 'Nouveaux Leads',
    count: 28,
    valueUsd: 4200,
    leads: [
      { name: 'Amadou Touré', source: 'Tunnel Capture FR', amountUsd: 69, status: 'Relance 24h' },
      { name: 'Claire Mensah', source: 'Share Funnel', amountUsd: 129, status: 'Démo planifiée' },
    ],
  },
  {
    stage: 'Qualification & Offre',
    count: 19,
    valueUsd: 5850,
    leads: [
      {
        name: 'David Koffi',
        source: 'Sous-compte Agence',
        amountUsd: 129,
        status: 'Proposition envoyée',
      },
      { name: 'Nadia Benali', source: 'Campagne EN/AR', amountUsd: 69, status: 'Appel de cadrage' },
    ],
  },
  {
    stage: 'Paiement & Onboarding',
    count: 14,
    valueUsd: 8400,
    leads: [
      {
        name: 'Jean-Luc Yao',
        source: 'Wave / Orange Money',
        amountUsd: 69,
        status: 'Encaissé ($)',
      },
      { name: 'Sofia Morales', source: 'Stripe Checkout', amountUsd: 129, status: 'Espace activé' },
    ],
  },
];

const FUNNEL_TEMPLATES = [
  {
    id: 'tpl-all-in-one',
    name: 'Tunnel All-in-One Présentation & Réservation',
    category: 'CRM & Rendez-vous',
    conversion: '16,4 %',
    clones: 312,
    sharedUrl: 'https://app.syncrolum.com/f/all-in-one-core',
  },
  {
    id: 'tpl-duplication',
    name: 'Share Funnel Duplication & Onboarding Équipe',
    category: 'Module Réseau',
    conversion: '19,2 %',
    clones: 485,
    sharedUrl: 'https://app.syncrolum.com/f/team-duplication-v2',
  },
  {
    id: 'tpl-momo-checkout',
    name: 'Page Offre Express Mobile Money & Carte (USD)',
    category: 'Paiements',
    conversion: '12,8 %',
    clones: 229,
    sharedUrl: 'https://app.syncrolum.com/f/usd-momo-checkout',
  },
];

const WALLET_TRANSACTIONS = [
  {
    id: 'TX-9041',
    gateway: 'Wave Mobile Money',
    label: 'Abonnement Unlimited / Growth (Annuel)',
    amountUsd: 55.0,
    type: 'Entrée',
    status: 'Confirmé',
  },
  {
    id: 'TX-9040',
    gateway: 'Orange Money',
    label: 'Encaissement tunnel client — Sous-compte #2',
    amountUsd: 129.0,
    type: 'Entrée',
    status: 'Confirmé',
  },
  {
    id: 'TX-9039',
    gateway: 'Stripe',
    label: 'Plan Scale / SaaS Pro (Mensuel)',
    amountUsd: 129.0,
    type: 'Entrée',
    status: 'Confirmé',
  },
  {
    id: 'TX-9038',
    gateway: 'MTN MoMo',
    label: 'Retrait vers compte opérateur vérifié',
    amountUsd: -340.0,
    type: 'Retrait',
    status: 'Traité',
  },
];

const SUB_ACCOUNTS_LIST = [
  {
    id: 'sub-1',
    name: 'Abidjan Growth Hub',
    role: 'OWNER',
    plan: 'Unlimited / Growth ($69/mo)',
    leads: 64,
    active: true,
  },
  {
    id: 'sub-2',
    name: 'Agence Digipros — Clients FR/EN',
    role: 'ADMIN',
    plan: 'Scale / SaaS Pro ($129/mo)',
    leads: 52,
    active: true,
  },
  {
    id: 'sub-3',
    name: 'Pôle Duplication & Formation',
    role: 'MEMBER',
    plan: 'Starter ($29/mo)',
    leads: 32,
    active: true,
  },
];

function isSupportedLocale(x: unknown): x is SupportedLocale {
  return x === 'fr' || x === 'en' || x === 'es' || x === 'de' || x === 'ar';
}

function isPlanSlug(x: unknown): x is PlanSlug {
  return x === 'starter' || x === 'growth' || x === 'agency';
}

export function AppWorkspaceShell({ activeModule }: { activeModule: AppModuleId }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const paramLang = searchParams.get('lang');
  const paramPlan = searchParams.get('plan');
  const paramBilling = searchParams.get('billing');

  const [locale, setLocale] = useState<SupportedLocale>(
    isSupportedLocale(paramLang) ? paramLang : 'fr',
  );
  const [plan, setPlan] = useState<PlanSlug>(isPlanSlug(paramPlan) ? paramPlan : 'growth');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    paramBilling === 'annual' ? 'annual' : 'monthly',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [simulatedMembers, setSimulatedMembers] = useState(148);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (isSupportedLocale(paramLang)) setLocale(paramLang);
    if (isPlanSlug(paramPlan)) setPlan(paramPlan);
    if (paramBilling === 'annual' || paramBilling === 'monthly') setBillingCycle(paramBilling);
  }, [paramLang, paramPlan, paramBilling]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const t = APP_I18N[locale];
  const currentLocaleMeta =
    SUPPORTED_LOCALES.find((item) => item.code === locale) ?? SUPPORTED_LOCALES[0]!;
  const currentTier = PRICING_TIERS.find((item) => item.id === plan) ?? PRICING_TIERS[1]!;
  const currentTierPrice =
    billingCycle === 'annual' ? currentTier.annualUsd : currentTier.monthlyUsd;

  const syncQuery = (next: {
    nextLocale?: SupportedLocale;
    nextPlan?: PlanSlug;
    nextBilling?: BillingCycle;
  }) => {
    const targetLocale = next.nextLocale ?? locale;
    const targetPlan = next.nextPlan ?? plan;
    const targetBilling = next.nextBilling ?? billingCycle;
    const url = buildPlatformTargetUrl({
      nextPath: pathname,
      plan: targetPlan,
      billingCycle: targetBilling,
      locale: targetLocale,
    });
    router.replace(url, { scroll: false });
  };

  const navItems: Array<{
    id: AppModuleId;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', href: PLATFORM_ROUTES.appDashboard, icon: LayoutDashboard },
    { id: 'crm', href: PLATFORM_ROUTES.appCrm, icon: Filter },
    { id: 'funnels', href: PLATFORM_ROUTES.appFunnels, icon: Layers },
    { id: 'wallet', href: PLATFORM_ROUTES.appWallet, icon: Wallet },
    { id: 'network', href: PLATFORM_ROUTES.appNetworkMarketing, icon: Network },
    { id: 'sub-accounts', href: PLATFORM_ROUTES.appSubAccounts, icon: Building2 },
  ];

  const handleCopyShareLink = (id: string, url: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {
        /* best-effort */
      });
    }
    setCopiedId(id);
    setToast(`Lien de clonage copié (${url})`);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const shellClass = 'min-h-screen bg-[#F4F1EA] text-[#0E1512]';
  const cardClass =
    'rounded-[20px] border border-[#E3DDD2] bg-white shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]';
  const darkPanelClass =
    'rounded-[20px] border border-[#1F2B26] bg-[#0E1512] text-[#F4F1EA] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]';
  const primaryBtnClass =
    'inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#1FD67A] px-4 py-2.5 text-xs font-bold text-[#0E1512] shadow-[0_10px_26px_-6px_rgba(31,214,122,0.35)] transition hover:bg-[#19BE6B]';
  const secondaryBtnClass =
    'inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#E3DDD2] bg-white px-3.5 py-2 text-xs font-semibold text-[#0E1512] transition hover:bg-[#FAF8F4]';
  const inputClass =
    'w-full rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] px-4 py-2.5 text-xs text-[#0E1512] placeholder:text-[#6E7A74] focus:border-[#0E1512] focus:bg-white focus:outline-none';

  const moduleCopy = t.modules[activeModule];

  return (
    <div dir={currentLocaleMeta.dir} lang={locale} className={shellClass}>
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E3DDD2] bg-[#F4F1EA]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E3DDD2] bg-white px-3 py-1.5 text-xs font-bold text-[#0E1512] transition hover:bg-[#FAF8F4]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#0B5D35]" />
              <span>{t.backHome}</span>
            </Link>

            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#0E1512] font-mono text-xs font-extrabold text-[#1FD67A]">
                S
              </span>
              <span className="text-sm font-extrabold text-[#0E1512]">Syncrolum OS V2</span>
              <span className="hidden rounded-[8px] bg-[#1FD67A]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0B5D35] sm:inline-block">
                {t.allInOneBadge}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Sélecteur de langue FR / EN / ES / DE / AR */}
            <div className="relative flex items-center">
              <Globe className="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-[#0B5D35]" />
              <select
                aria-label="Langue de l'espace"
                value={locale}
                onChange={(e) => {
                  const nextLocale = e.target.value as SupportedLocale;
                  setLocale(nextLocale);
                  syncQuery({ nextLocale });
                }}
                className="rounded-[10px] border border-[#E3DDD2] bg-white py-1.5 ps-8 pe-2.5 font-mono text-xs font-semibold text-[#0E1512]"
              >
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            {/* Sélecteur de plan USD */}
            <select
              aria-label="Formule tarifaire USD"
              value={plan}
              onChange={(e) => {
                const nextPlan = e.target.value as PlanSlug;
                setPlan(nextPlan);
                syncQuery({ nextPlan });
              }}
              className="rounded-[10px] border border-[#E3DDD2] bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-[#0E1512]"
            >
              {PRICING_TIERS.map((tier) => {
                const price = billingCycle === 'annual' ? tier.annualUsd : tier.monthlyUsd;
                return (
                  <option key={tier.id} value={tier.id}>
                    {tier.name} (${price}/mo)
                  </option>
                );
              })}
            </select>

            <button
              type="button"
              onClick={() => {
                const nextBilling: BillingCycle = billingCycle === 'monthly' ? 'annual' : 'monthly';
                setBillingCycle(nextBilling);
                syncQuery({ nextBilling });
              }}
              className={secondaryBtnClass}
            >
              {billingCycle === 'annual' ? t.billingAnnual : t.billingMonthly}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Sidebar Navigation */}
        <aside className="space-y-4 lg:col-span-3">
          <div className={`${cardClass} p-3`}>
            <p className="px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
              MODULES ALL-IN-ONE
            </p>
            <nav className="mt-1 space-y-1" aria-label="Navigation applicative">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.id;
                const targetHref = buildPlatformTargetUrl({
                  nextPath: item.href,
                  plan,
                  billingCycle,
                  locale,
                });

                return (
                  <Link
                    key={item.id}
                    href={targetHref}
                    className={`flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-xs font-bold transition ${
                      isActive
                        ? 'bg-[#0E1512] text-[#1FD67A]'
                        : 'text-[#4A5550] hover:bg-[#FAF8F4] hover:text-[#0E1512]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{t.modules[item.id].navLabel}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className={`${darkPanelClass} p-5`}>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#1FD67A]">
              {t.planLabel}
            </p>
            <p className="mt-1.5 text-base font-extrabold text-white">{currentTier.name}</p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#1FD67A]">
              ${currentTierPrice}{' '}
              <span className="text-xs font-normal text-[#9AA6A0]">
                / {billingCycle === 'annual' ? 'mo (annuel)' : 'mo'}
              </span>
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#9AA6A0]">
              Wave · Orange Money · MTN MoMo · Stripe · PayPal
            </p>
            <Link href="/#tarifs" className={`${primaryBtnClass} mt-4 w-full`}>
              <span>{t.upgradeCta}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <main className="space-y-6 lg:col-span-9">
          <div className={`${cardClass} p-6`}>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                  {currentLocaleMeta.label} · {t.currencyUnit}
                </span>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0E1512] sm:text-3xl">
                  {moduleCopy.title}
                </h1>
                <p className="mt-1.5 max-w-2xl text-sm text-[#4A5550]">{moduleCopy.subtitle}</p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setToast(`${moduleCopy.primaryAction} — prêt dans l’espace ${currentTier.name}.`)
                }
                className={primaryBtnClass}
              >
                <Plus className="h-4 w-4" />
                <span>{moduleCopy.primaryAction}</span>
              </button>
            </div>

            <div className="relative mt-5">
              <Search className="pointer-events-none absolute start-3.5 top-3 h-4 w-4 text-[#6E7A74]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className={`${inputClass} ps-10`}
              />
            </div>
          </div>

          {/* KPI Strip en USD */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className={`${cardClass} p-4`}>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                {t.kpis.revenue30d}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-[#0E1512]">
                $6 840
              </p>
              <p className="mt-1 font-mono text-[11px] font-semibold text-[#0B5D35]">
                +24 % · USD ($)
              </p>
            </div>

            <div className={`${cardClass} p-4`}>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                {t.kpis.activeLeads}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-[#0E1512]">
                61
              </p>
              <p className="mt-1 font-mono text-[11px] text-[#4A5550]">Pipeline actif</p>
            </div>

            <div className={`${cardClass} p-4`}>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                {t.kpis.conversionRate}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-[#0E1512]">
                14,8 %
              </p>
              <p className="mt-1 font-mono text-[11px] font-semibold text-[#0B5D35]">
                Tunnels &amp; relances
              </p>
            </div>

            <div className={`${cardClass} p-4`}>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                {t.kpis.activeSubAccounts}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-[#0E1512]">
                {simulatedMembers}
              </p>
              <p className="mt-1 font-mono text-[11px] text-[#4A5550]">3 sous-comptes actifs</p>
            </div>
          </div>

          {/* Module Body */}
          {activeModule === 'overview' && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className={`${cardClass} p-6`}>
                <h2 className="text-base font-bold text-[#0E1512]">
                  Accès rapide aux briques All-in-One
                </h2>
                <div className="mt-4 space-y-2.5">
                  {navItems
                    .filter((n) => n.id !== 'overview')
                    .map((n) => (
                      <Link
                        key={n.id}
                        href={buildPlatformTargetUrl({
                          nextPath: n.href,
                          plan,
                          billingCycle,
                          locale,
                        })}
                        className="flex items-center justify-between rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] px-4 py-3 text-xs font-bold text-[#0E1512] transition hover:bg-white"
                      >
                        <span>{t.modules[n.id].title}</span>
                        <ArrowRight className="h-4 w-4 text-[#0B5D35]" />
                      </Link>
                    ))}
                </div>
              </div>

              <div className={`${darkPanelClass} p-6`}>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#1FD67A]">
                  SYNCHRONISATION MULTI-TENANT
                </span>
                <h2 className="mt-1.5 text-lg font-bold text-white">
                  Langue, devise USD ($) et périmètre actif
                </h2>
                <ul className="mt-4 space-y-2.5 text-xs text-[#F4F1EA]/90">
                  <li>
                    · Langue active :{' '}
                    <strong className="text-white">{currentLocaleMeta.label}</strong> (défaut FR,
                    support EN, ES, DE/ALL, AR)
                  </li>
                  <li>
                    · Devise de facturation &amp; pilotage :{' '}
                    <strong className="text-[#1FD67A]">USD ($)</strong>
                  </li>
                  <li>
                    · Passerelles actives :{' '}
                    <strong className="text-white">
                      Wave, Orange Money, MTN MoMo, Stripe, PayPal
                    </strong>
                  </li>
                  <li>
                    · Conformité éditeur :{' '}
                    <strong className="text-white">DIGIPROS MEDIA LLP (OC440655)</strong>
                  </li>
                </ul>
              </div>
            </div>
          )}

          {activeModule === 'crm' && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {CRM_STAGES.map((col) => (
                <div key={col.stage} className={`${cardClass} p-5`}>
                  <div className="flex items-center justify-between border-b border-[#E3DDD2] pb-3">
                    <div>
                      <h2 className="text-sm font-bold text-[#0E1512]">{col.stage}</h2>
                      <p className="font-mono text-[11px] text-[#6E7A74]">
                        {col.count} leads · ${col.valueUsd}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 space-y-3">
                    {col.leads
                      .filter(
                        (lead) =>
                          !searchQuery.trim() ||
                          lead.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          lead.source.toLowerCase().includes(searchQuery.toLowerCase()),
                      )
                      .map((lead) => (
                        <div
                          key={lead.name}
                          className="rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-3.5"
                        >
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-bold text-[#0E1512]">{lead.name}</p>
                            <span className="font-mono text-xs font-bold tabular-nums text-[#0B5D35]">
                              ${lead.amountUsd}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#4A5550]">{lead.source}</p>
                          <span className="mt-2 inline-block rounded-[8px] bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0E1512]">
                            {lead.status}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeModule === 'funnels' && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {FUNNEL_TEMPLATES.filter(
                (tpl) =>
                  !searchQuery.trim() ||
                  tpl.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  tpl.category.toLowerCase().includes(searchQuery.toLowerCase()),
              ).map((tpl) => (
                <div key={tpl.id} className={`${cardClass} flex flex-col justify-between p-5`}>
                  <div>
                    <span className="rounded-[8px] bg-[#1FD67A]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#0B5D35]">
                      {tpl.category}
                    </span>
                    <h2 className="mt-3 text-sm font-bold text-[#0E1512]">{tpl.name}</h2>
                    <div className="mt-3 flex items-center justify-between font-mono text-xs text-[#4A5550]">
                      <span>Conv. : {tpl.conversion}</span>
                      <span>{tpl.clones} clones</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyShareLink(tpl.id, tpl.sharedUrl)}
                    className={`${secondaryBtnClass} mt-5 w-full justify-center`}
                  >
                    {copiedId === tpl.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#0B5D35]" />
                        <span>Lien copié</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copier le lien Share Funnel</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeModule === 'wallet' && (
            <div className={`${cardClass} overflow-x-auto p-6`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[#0B5D35]" />
                  <h2 className="text-base font-bold text-[#0E1512]">
                    Transactions &amp; Encaissements (USD)
                  </h2>
                </div>
                <span className="font-mono text-xs font-bold text-[#0B5D35]">
                  Solde disponible : $1 973.00 USD
                </span>
              </div>

              <table className="w-full min-w-[540px] text-start text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E3DDD2] font-mono text-[11px] uppercase text-[#6E7A74]">
                    <th className="pb-3 text-start">Réf.</th>
                    <th className="pb-3 text-start">Passerelle</th>
                    <th className="pb-3 text-start">Libellé</th>
                    <th className="pb-3 text-end">Montant (USD)</th>
                    <th className="pb-3 text-end">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3DDD2]">
                  {WALLET_TRANSACTIONS.filter(
                    (tx) =>
                      !searchQuery.trim() ||
                      tx.gateway.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      tx.label.toLowerCase().includes(searchQuery.toLowerCase()),
                  ).map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-3 font-mono text-xs text-[#6E7A74]">{tx.id}</td>
                      <td className="py-3 font-semibold text-[#0E1512]">{tx.gateway}</td>
                      <td className="py-3 text-[#4A5550]">{tx.label}</td>
                      <td
                        className={`py-3 text-end font-mono font-bold tabular-nums ${
                          tx.amountUsd >= 0 ? 'text-[#0B5D35]' : 'text-[#0E1512]'
                        }`}
                      >
                        {tx.amountUsd >= 0
                          ? `+$${tx.amountUsd.toFixed(2)}`
                          : `-$${Math.abs(tx.amountUsd).toFixed(2)}`}
                      </td>
                      <td className="py-3 text-end font-mono text-xs text-[#4A5550]">
                        {tx.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeModule === 'network' && (
            <div className={`${cardClass} p-6`}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                    MODULE INTÉGRÉ ALL-IN-ONE
                  </span>
                  <h2 className="mt-1 text-lg font-bold text-[#0E1512]">
                    Simulateur de duplication &amp; suivi des paliers
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#0B5D35]" />
                  <span className="font-mono text-sm font-extrabold tabular-nums">
                    {simulatedMembers} membres actifs
                  </span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                {[148, 250, 500, 1000].map((target) => (
                  <button
                    key={target}
                    type="button"
                    onClick={() => setSimulatedMembers(target)}
                    className={simulatedMembers === target ? primaryBtnClass : secondaryBtnClass}
                  >
                    Simuler {target} membres
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeModule === 'sub-accounts' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {SUB_ACCOUNTS_LIST.filter(
                (sub) =>
                  !searchQuery.trim() ||
                  sub.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  sub.plan.toLowerCase().includes(searchQuery.toLowerCase()),
              ).map((sub) => (
                <div key={sub.id} className={`${cardClass} p-5`}>
                  <div className="flex items-center justify-between">
                    <span className="rounded-[8px] bg-[#0E1512] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1FD67A]">
                      {sub.role}
                    </span>
                    <span className="font-mono text-xs text-[#4A5550]">{sub.leads} leads</span>
                  </div>
                  <h2 className="mt-3 text-sm font-bold text-[#0E1512]">{sub.name}</h2>
                  <p className="mt-1 font-mono text-xs text-[#0B5D35]">{sub.plan}</p>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 end-5 z-50 rounded-[12px] border border-[#1F2B26] bg-[#0E1512] px-4 py-3 font-mono text-xs font-medium text-[#F4F1EA]"
        >
          ✓ {toast}
        </div>
      )}
    </div>
  );
}
