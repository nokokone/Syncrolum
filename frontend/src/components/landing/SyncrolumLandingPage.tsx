'use client';

/* =======================================================================
   V33 — Landing publique Syncrolum.

   Base = composant complet fourni par le user (dictionnaire I18N 5
   langues + 3 paliers USD + toggle Mensuel/Annuel + modale auth).

   Adaptation clé pour rester compatible avec le pipeline PROTECTED du
   CLAUDE.md : les POST /api/auth/login et /api/auth/signup passent par
   le wrapper api() de @/lib/api, qui attache automatiquement le token
   CSRF (double-submit cookie) et gère auto-refresh + credentials.
   Un fetch() direct serait refusé en 403 CSRF_INVALID.

   L'endpoint register n'existe pas dans ce codebase — on cible donc
   directement /api/auth/signup (le fallback 404 hérité du code source
   initial a été retiré).
   ======================================================================= */

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, ChevronDown, Globe, Menu, Play, X } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { getLocalizedPlanCopy } from '@/lib/platformRoutes';

export type SupportedLocale = 'fr' | 'en' | 'es' | 'de' | 'ar';
export type PlanSlug = 'starter' | 'growth' | 'agency';
export type BillingCycle = 'monthly' | 'annual';
export type ModalActionType = 'connexion' | PlanSlug;

export const SUPPORTED_LOCALES: {
  code: SupportedLocale;
  label: string;
  shortLabel: string;
  dir: 'ltr' | 'rtl';
}[] = [
  { code: 'fr', label: 'Français (FR)', shortLabel: 'FR', dir: 'ltr' },
  { code: 'en', label: 'English (EN)', shortLabel: 'EN', dir: 'ltr' },
  { code: 'es', label: 'Español (ES)', shortLabel: 'ES', dir: 'ltr' },
  { code: 'de', label: 'Deutsch (DE / ALL)', shortLabel: 'DE', dir: 'ltr' },
  { code: 'ar', label: 'العربية (AR)', shortLabel: 'AR', dir: 'rtl' },
];

interface LandingCopy {
  eyebrow: string;
  heroTitlePrefix: string;
  heroTitleHighlight: string;
  heroSubtitle: string;
  heroBenefits: [string, string, string];
  heroCta: string;
  heroTrustLine: string;
  ratingLabel: string;
  navHowItWorks: string;
  navFeatures: string;
  navTestimonials: string;
  navPricing: string;
  navFaq: string;
  navLogin: string;
  navStart: string;
  multilingualCardTitle: string;
  multilingualCardDesc: string;
  pricingEyebrow: string;
  pricingTitle: string;
  pricingSubtitle: string;
  monthlyLabel: string;
  annualLabel: string;
  annualBadge: string;
  perMonthSuffix: string;
  guaranteeLine: string;
  finalCtaEyebrow: string;
  finalCtaTitle: string;
  finalCtaSubtitle: string;
  finalCtaButton: string;
  legalCgv: string;
  legalPrivacy: string;
  legalNotice: string;
}

const I18N_DICTIONARY: Record<SupportedLocale, LandingCopy> = {
  fr: {
    eyebrow: 'PLATEFORME ALL-IN-ONE · CRM · TUNNELS · RÉSEAU · MOBILE MONEY',
    heroTitlePrefix: 'Remplacez 5 outils par une seule plateforme',
    heroTitleHighlight: 'All-in-One',
    heroSubtitle:
      'Syncrolum est votre Business & Growth OS : CRM, pipelines, tunnels et modèles clonables, automatisations de relance, portefeuille Mobile Money, sous-comptes cloisonnés et module Réseau — tout dans un seul espace. Essayez 14 jours satisfait ou remboursé.',
    heroBenefits: [
      'CRM + tunnels + automatisations réunis',
      'Mobile Money natif + Stripe & PayPal',
      'Sous-comptes & module Réseau inclus',
    ],
    heroCta: 'Démarrer avec Syncrolum',
    heroTrustLine: '✓ Mise en place rapide · ✓ Agences & sous-comptes inclus · ✓ Garantie 14 jours',
    ratingLabel: '4.9/5 · Déjà adopté par des leaders, agences et équipes commerciales',
    navHowItWorks: 'Comment ça marche',
    navFeatures: 'Fonctionnalités',
    navTestimonials: 'Témoignages',
    navPricing: 'Tarifs',
    navFaq: 'FAQ',
    navLogin: 'Connexion',
    navStart: 'Lancer mon espace',
    multilingualCardTitle: 'SaaS Multilingue (FR par défaut, EN, ES, DE/ALL, AR)',
    multilingualCardDesc:
      "Déployez vos espaces, parcours et campagnes en français par défaut ainsi qu'en anglais, espagnol, allemand et arabe (avec prise en charge RTL).",
    pricingEyebrow: '3 PALIERS ALL-IN-ONE · FACTURATION EN USD ($)',
    pricingTitle: 'Trois formules claires, de Starter à Scale',
    pricingSubtitle:
      'Démarrez dès $29/mois (Starter), passez à Unlimited à $69/mois pour la plateforme complète, ou Scale à $129/mois pour l’agence. Paiement Mobile Money, carte ou PayPal.',
    monthlyLabel: 'Mensuel',
    annualLabel: 'Annuel',
    annualBadge: '-20 % ENV.',
    perMonthSuffix: '/ MOIS',
    guaranteeLine:
      '✓ GARANTIE SATISFAIT OU REMBOURSÉ 14 JOURS · PAIEMENT EN $ VIA MOBILE MONEY, CARTE & PAYPAL',
    finalCtaEyebrow: 'PRÊT À DÉMARRER',
    finalCtaTitle: "Centralisez vos opérations et accélérez votre réseau dès aujourd'hui",
    finalCtaSubtitle:
      'Déployez votre espace Syncrolum avec CRM, duplication réseau, tunnels, support multilingue et encaissements Mobile Money.',
    finalCtaButton: 'Accéder aux formules Syncrolum',
    legalCgv: 'CGV',
    legalPrivacy: 'Confidentialité',
    legalNotice: 'Mentions légales',
  },
  en: {
    eyebrow: 'ALL-IN-ONE PLATFORM · CRM · FUNNELS · NETWORK · MOBILE MONEY',
    heroTitlePrefix: 'Replace 5 tools with one platform',
    heroTitleHighlight: 'All-in-One',
    heroSubtitle:
      'Syncrolum is your Business & Growth OS: CRM, pipelines, clonable funnels and templates, follow-up automations, Mobile Money wallet, isolated sub-accounts, and a built-in Network module — all in one workspace. 14-day money-back guarantee.',
    heroBenefits: [
      'CRM + funnels + automations unified',
      'Native Mobile Money + Stripe & PayPal',
      'Sub-accounts & Network module included',
    ],
    heroCta: 'Start with Syncrolum',
    heroTrustLine: '✓ Fast setup · ✓ Agencies & sub-accounts included · ✓ 14-day guarantee',
    ratingLabel: '4.9/5 · Trusted by network leaders, agencies, and growth teams',
    navHowItWorks: 'How it works',
    navFeatures: 'Features',
    navTestimonials: 'Reviews',
    navPricing: 'Pricing',
    navFaq: 'FAQ',
    navLogin: 'Sign in',
    navStart: 'Launch workspace',
    multilingualCardTitle: 'Multilingual SaaS (FR default, EN, ES, DE/ALL, AR)',
    multilingualCardDesc:
      'Launch workspaces, funnels, and campaigns in French by default as well as English, Spanish, German, and Arabic (with full RTL support).',
    pricingEyebrow: '3 ALL-IN-ONE TIERS · BILLED IN USD ($)',
    pricingTitle: 'Three clear tiers, from Starter to Scale',
    pricingSubtitle:
      'Start at $29/month (Starter), unlock the full platform at $69/month (Unlimited), or run an agency at $129/month (Scale). Mobile Money, card, or PayPal.',
    monthlyLabel: 'Monthly',
    annualLabel: 'Annual',
    annualBadge: '~20% OFF',
    perMonthSuffix: '/ MONTH',
    guaranteeLine: '✓ 14-DAY MONEY-BACK GUARANTEE · USD PRICING WITH MOBILE MONEY, CARD & PAYPAL',
    finalCtaEyebrow: 'READY TO LAUNCH',
    finalCtaTitle: 'Centralize operations and accelerate your network today',
    finalCtaSubtitle:
      'Deploy Syncrolum with CRM, network duplication, funnels, multilingual support, and Mobile Money payments.',
    finalCtaButton: 'View Syncrolum plans',
    legalCgv: 'Terms of Sale',
    legalPrivacy: 'Privacy',
    legalNotice: 'Legal Notice',
  },
  es: {
    eyebrow: 'SISTEMA OPERATIVO MULTI-TENANT · CRM, RED Y MOBILE MONEY',
    heroTitlePrefix: 'Gestiona tu crecimiento, tu red y tus cobros',
    heroTitleHighlight: 'en un solo espacio',
    heroSubtitle:
      'Syncrolum centraliza tu CRM, embudos de conversión, duplicación de equipos MLM y cobros con Wave, Orange Money y MTN MoMo para lanzar en menos de 48 horas.',
    heroBenefits: [
      'Mobile Money nativo (Wave, Orange, MTN)',
      'Duplicación de equipo y Share Funnels',
      'Aislamiento estricto por organización',
    ],
    heroCta: 'Empezar con Syncrolum',
    heroTrustLine: '✓ Puesta en marcha rápida · ✓ Agencias y subcuentas · ✓ Garantía de 14 días',
    ratingLabel: '4.9/5 · Elegido por líderes de red, agencias y equipos comerciales',
    navHowItWorks: 'Cómo funciona',
    navFeatures: 'Funciones',
    navTestimonials: 'Testimonios',
    navPricing: 'Precios',
    navFaq: 'FAQ',
    navLogin: 'Iniciar sesión',
    navStart: 'Crear espacio',
    multilingualCardTitle: 'SaaS Multilingüe (FR por defecto, EN, ES, DE/ALL, AR)',
    multilingualCardDesc:
      'Configura espacios y embudos en francés por defecto, además de inglés, español, alemán y árabe (con soporte RTL).',
    pricingEyebrow: 'PRECIOS ADAPTADOS · FACTURACIÓN EN USD ($)',
    pricingTitle: 'Tres planes diseñados para África y mercados globales',
    pricingSubtitle:
      'Empieza desde $29/mes (Starter), desbloquea la plataforma completa a $69/mes (Unlimited), o gestiona una agencia a $129/mes (Scale). Mobile Money, tarjeta o PayPal.',
    monthlyLabel: 'Mensual',
    annualLabel: 'Anual',
    annualBadge: '~20% DTO.',
    perMonthSuffix: '/ MES',
    guaranteeLine:
      '✓ GARANTÍA DE DEVOLUCIÓN DE 14 DÍAS · PRECIOS EN USD CON MOBILE MONEY, TARJETA Y PAYPAL',
    finalCtaEyebrow: 'LISTO PARA EMPEZAR',
    finalCtaTitle: 'Centraliza tus operaciones y acelera tu red desde hoy',
    finalCtaSubtitle:
      'Despliega Syncrolum con CRM, duplicación de red, embudos, soporte multilingüe y cobros Mobile Money.',
    finalCtaButton: 'Ver planes de Syncrolum',
    legalCgv: 'Términos de Venta',
    legalPrivacy: 'Privacidad',
    legalNotice: 'Aviso Legal',
  },
  de: {
    eyebrow: 'MULTI-TENANT-BETRIEBSSYSTEM · CRM, NETZWERK & MOBILE MONEY',
    heroTitlePrefix: 'Steuern Sie Wachstum, Netzwerk und Zahlungen',
    heroTitleHighlight: 'in einem einzigen Bereich',
    heroSubtitle:
      'Syncrolum bündelt CRM, Funnels, MLM-Teamduplizierung sowie Wave, Orange Money und MTN MoMo für den Start in unter 48 Stunden.',
    heroBenefits: [
      'Natives Mobile Money (Wave, Orange, MTN)',
      'Teamduplizierung & Share Funnels',
      'Strikt getrennte Organisationsdaten',
    ],
    heroCta: 'Mit Syncrolum starten',
    heroTrustLine: '✓ Schnelle Einrichtung · ✓ Agenturen & Subkonten · ✓ 14 Tage Garantie',
    ratingLabel: '4.9/5 · Genutzt von Netzwerkleitern, Agenturen und Vertriebsteams',
    navHowItWorks: "So funktioniert's",
    navFeatures: 'Funktionen',
    navTestimonials: 'Stimmen',
    navPricing: 'Preise',
    navFaq: 'FAQ',
    navLogin: 'Login',
    navStart: 'Workspace starten',
    multilingualCardTitle: 'Mehrsprachiges SaaS (FR Standard, EN, ES, DE/ALL, AR)',
    multilingualCardDesc:
      'Nutzen Sie Workspaces und Funnels standardmäßig auf Französisch sowie auf Englisch, Spanisch, Deutsch und Arabisch (inkl. RTL).',
    pricingEyebrow: 'PREISMODELLE IN USD ($)',
    pricingTitle: 'Drei Pakete für Afrika und internationale Teams',
    pricingSubtitle:
      'Starten Sie ab $29/Monat (Starter), schalten Sie die Plattform für $69/Monat frei (Unlimited) oder leiten Sie eine Agentur für $129/Monat (Scale). Mobile Money, Karte oder PayPal.',
    monthlyLabel: 'Monatlich',
    annualLabel: 'Jährlich',
    annualBadge: '~20 % SPAREN',
    perMonthSuffix: '/ MONAT',
    guaranteeLine: '✓ 14 TAGE GELD-ZURÜCK-GARANTIE · USD-PREISE MIT MOBILE MONEY, KARTE & PAYPAL',
    finalCtaEyebrow: 'BEREIT ZUM START',
    finalCtaTitle: 'Zentralisieren Sie Abläufe und beschleunigen Sie Ihr Netzwerk',
    finalCtaSubtitle:
      'Starten Sie Syncrolum mit CRM, Netzwerkduplizierung, Funnels, Mehrsprachigkeit und Mobile-Money-Zahlungen.',
    finalCtaButton: 'Pakete ansehen',
    legalCgv: 'AGB',
    legalPrivacy: 'Datenschutz',
    legalNotice: 'Impressum',
  },
  ar: {
    eyebrow: 'نظام تشغيل متعدد المستأجرين · CRM والشبكات وMOBILE MONEY',
    heroTitlePrefix: 'أدِر نموك وشبكتك ومدفوعاتك',
    heroTitleHighlight: 'في مساحة عمل واحدة',
    heroSubtitle:
      'يجمع Syncrolum بين إدارة العملاء CRM ومسارات التحويل ومضاعفة فرق الشبكات ومدفوعات Wave وOrange Money وMTN MoMo للانطلاق خلال أقل من 48 ساعة.',
    heroBenefits: [
      'دعم أصلي لـ Mobile Money (Wave وOrange وMTN)',
      'مضاعفة الفريق ومشاركة المسارات Share Funnels',
      'عزل صارم لبيانات كل منظمة',
    ],
    heroCta: 'ابدأ مع Syncrolum',
    heroTrustLine: '✓ إعداد سريع · ✓ دعم الوكالات والحسابات الفرعية · ✓ ضمان 14 يوماً',
    ratingLabel: '4.9/5 · موثوق من قادة الشبكات والوكالات وفرق المبيعات',
    navHowItWorks: 'كيف يعمل',
    navFeatures: 'المزايا',
    navTestimonials: 'الآراء',
    navPricing: 'الأسعار',
    navFaq: 'الأسئلة',
    navLogin: 'تسجيل الدخول',
    navStart: 'ابدأ مساحتك',
    multilingualCardTitle: 'نظام متعدد اللغات (الفرنسية افتراضياً، EN، ES، DE/ALL، AR)',
    multilingualCardDesc:
      'أطلق مساحات العمل والمسارات بالفرنسية افتراضياً مع دعم الإنجليزية والإسبانية والألمانية والعربية (بما في ذلك اتجاه RTL).',
    pricingEyebrow: 'باقات تسعير بالدولار الأمريكي ($)',
    pricingTitle: 'ثلاث باقات مرنة للأسواق الأفريقية والدولية',
    pricingSubtitle:
      'ابدأ من $29/شهرياً (Starter)، أو فعّل المنصة الكاملة بـ $69/شهرياً (Unlimited)، أو أدِر وكالة بـ $129/شهرياً (Scale). Mobile Money أو بطاقات الدفع أو PayPal.',
    monthlyLabel: 'شهري',
    annualLabel: 'سنوي',
    annualBadge: 'خصم ~20%',
    perMonthSuffix: '/ شهرياً',
    guaranteeLine:
      '✓ ضمان استرداد خلال 14 يوماً · تسعير بالدولار مع MOBILE MONEY والبطاقات وPAYPAL',
    finalCtaEyebrow: 'جاهز للانطلاق',
    finalCtaTitle: 'وحّد عملياتك وسرّع نمو شبكتك من اليوم',
    finalCtaSubtitle:
      'فعّل Syncrolum مع CRM ومضاعفة الشبكة والمسارات والدعم متعدد اللغات ومدفوعات Mobile Money.',
    finalCtaButton: 'استعراض الباقات',
    legalCgv: 'شروط البيع',
    legalPrivacy: 'الخصوصية',
    legalNotice: 'الإشعار القانوني',
  },
};

interface PricingTier {
  id: PlanSlug;
  name: string;
  badge: string;
  target: string;
  monthlyUsd: number;
  annualUsd: number;
  featured?: boolean;
}

/**
 * La ligne d'héritage cumulatif (« Tout le plan … + les autres
 * avantages ») et les avantages de chaque palier viennent de
 * `getLocalizedPlanCopy` (src/lib/platformRoutes.ts), source unique
 * traduite en FR / EN / ES / DE / AR.
 */

/** Badge et public cible traduits ; FR = valeurs de PRICING_TIERS. */
const PRICING_TIER_TRANSLATIONS: Record<
  Exclude<SupportedLocale, 'fr'>,
  Record<PlanSlug, { badge: string; target: string }>
> = {
  en: {
    starter: {
      badge: 'GET STARTED',
      target: 'Entrepreneurs, shops, service providers and first workspaces.',
    },
    growth: { badge: 'RECOMMENDED', target: 'Sales teams, leaders and fast-growing businesses.' },
    agency: {
      badge: 'AGENCY',
      target: 'Agencies, multi-team organizations and multi-account management.',
    },
  },
  es: {
    starter: {
      badge: 'INICIO',
      target: 'Emprendedores, tiendas, proveedores de servicios y primeros espacios de trabajo.',
    },
    growth: {
      badge: 'RECOMENDADO',
      target: 'Equipos comerciales, líderes y negocios en fuerte crecimiento.',
    },
    agency: {
      badge: 'AGENCIA',
      target: 'Agencias, organizaciones multiequipo y gestión multicuenta.',
    },
  },
  de: {
    starter: {
      badge: 'EINSTIEG',
      target: 'Gründer, Shops, Dienstleister und erste Arbeitsbereiche.',
    },
    growth: {
      badge: 'EMPFOHLEN',
      target: 'Vertriebsteams, Leader und schnell wachsende Unternehmen.',
    },
    agency: {
      badge: 'AGENTUR',
      target: 'Agenturen, Organisationen mit mehreren Teams und Multi-Account-Verwaltung.',
    },
  },
  ar: {
    starter: {
      badge: 'البداية',
      target: 'روّاد الأعمال والمتاجر ومقدّمو الخدمات ومساحات العمل الأولى.',
    },
    growth: { badge: 'موصى به', target: 'فرق المبيعات والقادة والأنشطة سريعة النمو.' },
    agency: { badge: 'وكالة', target: 'الوكالات والمؤسسات متعددة الفرق وإدارة الحسابات المتعددة.' },
  },
};

const CHOOSE_PLAN_LABEL: Record<SupportedLocale, string> = {
  fr: 'Choisir',
  en: 'Choose',
  es: 'Elegir',
  de: 'Wählen',
  ar: 'اختر',
};

const PRICING_TIERS: readonly PricingTier[] = [
  {
    id: 'starter',
    name: 'Starter',
    badge: 'DÉMARRAGE',
    target: 'Entrepreneurs, boutiques, prestataires et premiers espaces de travail.',
    monthlyUsd: 29,
    annualUsd: 23,
  },
  {
    id: 'growth',
    name: 'Unlimited / Growth',
    badge: 'RECOMMANDÉ',
    target: 'Équipes commerciales, leaders et activités en forte croissance.',
    monthlyUsd: 69,
    annualUsd: 55,
    featured: true,
  },
  {
    id: 'agency',
    name: 'Scale / SaaS Pro',
    badge: 'AGENCE',
    target: 'Agences, organisations multi-équipes et gestion multi-comptes.',
    monthlyUsd: 129,
    annualUsd: 103,
  },
];

interface ComparisonRow {
  label: string;
  starter: string;
  growth: string;
  agency: string;
}

const COMPARISON_ROWS: readonly ComparisonRow[] = [
  {
    label: 'Organisations & sous-comptes',
    starter: '1 + 3 sous-comptes',
    growth: 'Étendus',
    agency: 'Illimité · cloisonné',
  },
  { label: 'CRM Kanban & contacts', starter: 'Standard', growth: 'Avancé', agency: 'Avancé' },
  {
    label: 'Tunnels & Share Funnels',
    starter: 'Essentiels',
    growth: 'Clonables',
    agency: 'Clonables + scope agence',
  },
  {
    label: 'Automatisations de relance',
    starter: 'Basique',
    growth: '✓ Avancées',
    agency: '✓ Avancées',
  },
  { label: 'Module Réseau & Duplication', starter: '—', growth: '✓ Complet', agency: '✓ Complet' },
  {
    label: 'Portefeuille & retraits Mobile Money',
    starter: '✓',
    growth: '✓',
    agency: '✓ + reporting',
  },
  { label: 'Paiements Stripe / PayPal', starter: '✓', growth: '✓', agency: '✓' },
  { label: 'Support', starter: 'Email', growth: 'Email prioritaire', agency: 'Dédié + onboarding' },
];

const FAQ_ITEMS = [
  {
    id: 'isolation',
    question: "Comment fonctionne l'isolation entre organisations et sous-comptes ?",
    answer:
      "Chaque organisation (principale ou sous-compte agence) dispose d'un périmètre cloisonné et d'un contrôle d'accès par rôle (OWNER, ADMIN, MEMBER) afin que les données restent séparées.",
  },
  {
    id: 'paiements',
    question: 'Quels moyens de paiement sont pris en charge ?',
    answer:
      'Les tarifs sont affichés en USD ($) pour stabiliser la valeur, avec encaissement via Mobile Money (Wave, Orange Money, MTN MoMo) ainsi que par carte bancaire et PayPal.',
  },
  {
    id: 'multilingue',
    question: 'Quelles langues sont disponibles dans Syncrolum ?',
    answer:
      "Le français (FR) est configuré par défaut, avec prise en charge multilingue de l'anglais (EN), l'espagnol (ES), l'allemand (DE / ALL) et l'arabe (AR avec direction RTL).",
  },
  {
    id: 'duplication',
    question: 'Comment fonctionne la duplication de système et les Share Funnels ?',
    answer:
      "Les leaders et membres peuvent partager des codes de duplication ou cloner des modèles de tunnels prêts à l'emploi pour permettre à leur équipe de démarrer rapidement.",
  },
  {
    id: 'garantie',
    question: 'Comment fonctionne la garantie de 14 jours ?',
    answer:
      'Vous disposez de 14 jours après votre commande pour tester la plateforme et demander un remboursement intégral par contact direct si la solution ne correspond pas à vos besoins.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Yannick B.',
    role: 'LEADER RÉSEAU · ABIDJAN',
    tag: 'RÉSEAU',
    accent: true,
    quote:
      "La visibilité sur les volumes de branche, les rangs et les Share Funnels simplifie énormément l'accompagnement des nouveaux partenaires.",
  },
  {
    name: 'Sonia K.',
    role: "FONDATRICE D'AGENCE",
    tag: 'AGENCE',
    accent: false,
    quote:
      'Gérer plusieurs sous-comptes clients avec des données cloisonnées nous évite toute confusion entre les campagnes et les pipelines.',
  },
  {
    name: 'Moussa D.',
    role: 'E-COMMERÇANT · DAKAR',
    tag: 'MOBILE MONEY',
    accent: true,
    quote:
      "Le suivi des encaissements Mobile Money et des retraits depuis un seul portefeuille est clair et rassurant pour l'équipe.",
  },
  {
    name: 'Élodie T.',
    role: 'CONSULTANTE & FORMATRICE',
    tag: 'MULTILINGUE',
    accent: false,
    quote:
      "Basculer les parcours entre le français par défaut, l'anglais ou l'arabe selon l'équipe est très pratique sur le terrain.",
  },
  {
    name: 'Karim O.',
    role: 'DÉVELOPPEUR PARTENAIRE',
    tag: 'STACK',
    accent: true,
    quote:
      "Une base Next.js, TypeScript et PostgreSQL structurée qui permet d'itérer proprement sur les besoins métier.",
  },
  {
    name: 'Fatoumata S.',
    role: 'ENTREPRENEURE · BAMAKO',
    tag: 'DUPLICATION',
    accent: false,
    quote:
      "Les scripts d'approche et le simulateur de projection aident les nouveaux membres à se fixer des objectifs concrets dès leur arrivée.",
  },
];

function normalizeLocale(input: string | undefined): SupportedLocale {
  const match = SUPPORTED_LOCALES.find((l) => l.code === input);
  return match?.code ?? 'fr';
}

interface SyncrolumLandingPageProps {
  locale?: string;
}

export function SyncrolumLandingPage({ locale: localeFromUrl }: SyncrolumLandingPageProps = {}) {
  const [locale, setLocale] = useState<SupportedLocale>(normalizeLocale(localeFromUrl));
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string | null>('isolation');
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoSeconds, setDemoSeconds] = useState(0);
  const [actionModalType, setActionModalType] = useState<ModalActionType | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const t = I18N_DICTIONARY[locale];
  const currentLocaleMeta =
    SUPPORTED_LOCALES.find((item) => item.code === locale) ?? SUPPORTED_LOCALES[0]!;

  const showToast = (msg: string) => setToastMessage(msg);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (!demoOpen) {
      setDemoSeconds(0);
      return;
    }
    const interval = window.setInterval(() => {
      setDemoSeconds((prev) => (prev < 150 ? prev + 1 : 150));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [demoOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDemoOpen(false);
        setActionModalType(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const openAuthModal = (type: ModalActionType) => {
    setFormError(null);
    setActionModalType(type);
  };

  interface AuthResponse {
    message?: string;
    redirectTo?: string;
  }

  const handleOauthRedirect = (provider: 'google' | 'facebook') => {
    if (submitting || !actionModalType) return;
    setFormError(null);
    setSubmitting(true);

    const planForOauth = actionModalType === 'connexion' ? '' : actionModalType;
    const nextPath =
      actionModalType === 'connexion'
        ? '/app'
        : `/app/os?plan=${planForOauth}&billing=${billingCycle}&lang=${locale}`;

    const params = new URLSearchParams({
      next: nextPath,
      locale,
      billing: billingCycle,
    });
    if (planForOauth) params.set('plan', planForOauth);

    window.location.assign(`/api/auth/oauth/${provider}/start?${params.toString()}`);
  };

  const handleActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = emailInput.trim();
    if (!cleanEmail || !actionModalType || submitting) return;

    setSubmitting(true);
    setFormError(null);

    const isLogin = actionModalType === 'connexion';
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';
    const payload = isLogin
      ? {
          email: cleanEmail,
          locale,
          ...(passwordInput ? { password: passwordInput } : {}),
        }
      : {
          email: cleanEmail,
          plan: actionModalType,
          billingCycle,
          locale,
          ...(fullNameInput.trim() ? { fullName: fullNameInput.trim() } : {}),
          ...(passwordInput ? { password: passwordInput } : {}),
        };

    try {
      // api() wrapper: CSRF auto-attached (double-submit), credentials included,
      // auto-refresh on 401 — bypasser le wrapper = 403 CSRF_INVALID garanti.
      const data = await api<AuthResponse>(endpoint, {
        method: 'POST',
        body: payload,
      });

      setActionModalType(null);
      setEmailInput('');
      setPasswordInput('');
      setFullNameInput('');
      showToast(
        data.message ||
          (isLogin
            ? `Connexion réussie (${currentLocaleMeta.shortLabel}).`
            : `Accès ${actionModalType.toUpperCase()} préparé (${currentLocaleMeta.shortLabel}).`),
      );

      if (data.redirectTo) {
        window.location.assign(data.redirectTo);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(
          err.message || (isLogin ? 'Connexion impossible.' : 'Inscription impossible.'),
        );
      } else {
        setFormError('Erreur réseau lors de la connexion à /api/auth.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const formatDemoTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = String(sec % 60).padStart(2, '0');
    return `${mins}:${rem} / 2:30`;
  };

  const primaryCtaClass =
    'inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#1FD67A] px-5 py-2.5 text-sm font-bold text-[#0E1512] shadow-[0_10px_26px_-6px_rgba(31,214,122,0.35)] transition hover:bg-[#19BE6B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E1512]';
  const secondaryCtaClass =
    'inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#E3DDD2] bg-white px-4 py-2 text-sm font-semibold text-[#0E1512] transition hover:bg-[#FAF8F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E1512]';
  const cardClass =
    'rounded-[20px] border border-[#E3DDD2] bg-white shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]';
  const darkPanelClass =
    'rounded-[20px] border border-[#1F2B26] bg-[#0E1512] text-[#F4F1EA] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]';
  const inputClass =
    'w-full rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] px-4 py-3 text-sm text-[#0E1512] placeholder:text-[#6E7A74] focus:border-[#0E1512] focus:bg-white focus:outline-none';
  const shellClass = 'min-h-screen bg-[#F4F1EA] text-[#0E1512] overflow-x-hidden';

  return (
    <div dir={currentLocaleMeta.dir} lang={locale} className={shellClass}>
      {/* NAVBAR + SÉLECTEUR MULTILINGUE */}
      <header className="sticky top-0 z-40 border-b border-[#E3DDD2] bg-[#F4F1EA]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[12px] border border-[#1F2B26] bg-[#0E1512] font-mono text-sm font-extrabold text-[#1FD67A] transition-transform group-hover:scale-105">
              S
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-extrabold tracking-tight text-[#0E1512]">
                Syncrolum
              </span>
              <span className="hidden rounded-[10px] bg-[#1FD67A]/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35] sm:inline-block">
                ALL-IN-ONE
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 lg:flex" aria-label="Navigation principale">
            <a
              href="#comment-ca-marche"
              className="text-sm font-medium text-[#4A5550] transition-colors hover:text-[#0E1512]"
            >
              {t.navHowItWorks}
            </a>
            <a
              href="#fonctionnalites"
              className="text-sm font-medium text-[#4A5550] transition-colors hover:text-[#0E1512]"
            >
              {t.navFeatures}
            </a>
            <a
              href="#temoignages"
              className="text-sm font-medium text-[#4A5550] transition-colors hover:text-[#0E1512]"
            >
              {t.navTestimonials}
            </a>
            <a
              href="#tarifs"
              className="text-sm font-medium text-[#4A5550] transition-colors hover:text-[#0E1512]"
            >
              {t.navPricing}
            </a>
            <a
              href="#faq"
              className="text-sm font-medium text-[#4A5550] transition-colors hover:text-[#0E1512]"
            >
              {t.navFaq}
            </a>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <label htmlFor="locale-select" className="sr-only">
              Langue
            </label>
            <div className="relative flex items-center">
              <Globe className="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-[#0B5D35]" />
              <select
                id="locale-select"
                value={locale}
                onChange={(e) => setLocale(e.target.value as SupportedLocale)}
                aria-label="Sélecteur de langue"
                className="rounded-[12px] border border-[#E3DDD2] bg-white py-2 ps-8 pe-3 font-mono text-xs font-semibold text-[#0E1512] transition hover:bg-[#FAF8F4]"
              >
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => openAuthModal('connexion')}
              className={secondaryCtaClass}
            >
              {t.navLogin}
            </button>
            <a href="#tarifs" className={primaryCtaClass}>
              {t.navStart}
            </a>
          </div>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-[12px] border border-[#E3DDD2] bg-white p-2.5 text-[#0E1512] transition hover:bg-[#FAF8F4] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#E3DDD2] bg-[#FAF8F4] px-4 pb-6 pt-4 md:hidden">
            <div className="mb-4 flex flex-wrap gap-1.5">
              {SUPPORTED_LOCALES.map((loc) => (
                <button
                  key={loc.code}
                  type="button"
                  onClick={() => setLocale(loc.code)}
                  className={`rounded-[10px] px-2.5 py-1 font-mono text-xs font-semibold ${
                    locale === loc.code
                      ? 'bg-[#0E1512] text-[#1FD67A]'
                      : 'border border-[#E3DDD2] bg-white text-[#4A5550]'
                  }`}
                >
                  {loc.shortLabel}
                </button>
              ))}
            </div>

            <nav className="flex flex-col space-y-1.5">
              {[
                ['#comment-ca-marche', t.navHowItWorks],
                ['#fonctionnalites', t.navFeatures],
                ['#temoignages', t.navTestimonials],
                ['#tarifs', t.navPricing],
                ['#faq', t.navFaq],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-[12px] px-3 py-2.5 text-sm font-medium text-[#4A5550] hover:bg-white hover:text-[#0E1512]"
                >
                  {label}
                </a>
              ))}
            </nav>

            <div className="mt-4 flex flex-col gap-2.5 border-t border-[#E3DDD2] pt-4">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAuthModal('connexion');
                }}
                className={`${secondaryCtaClass} w-full justify-center py-2.5`}
              >
                {t.navLogin}
              </button>
              <a
                href="#tarifs"
                onClick={() => setMobileMenuOpen(false)}
                className={`${primaryCtaClass} w-full py-3`}
              >
                {t.navStart}
              </a>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* HERO */}
        <section className="px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pb-24">
          <div className="mx-auto max-w-5xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-[10px] border border-[#E3DDD2] bg-white px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
              <span className="h-2 w-2 rounded-full bg-[#1FD67A]" />
              <span>{t.eyebrow}</span>
            </div>

            <h1 className="mx-auto max-w-4xl text-4xl font-extrabold leading-[1.1] tracking-tight text-[#0E1512] sm:text-5xl lg:text-[56px]">
              {t.heroTitlePrefix} <span className="text-[#0B5D35]">{t.heroTitleHighlight}</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#4A5550] sm:text-lg">
              {t.heroSubtitle}
            </p>

            <ul className="mx-auto mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-sm font-semibold text-[#0E1512]">
              {t.heroBenefits.map((benefit) => (
                <li key={benefit} className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1FD67A]/20 text-[#0B5D35]">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-col items-center">
              <a href="#tarifs" className={`${primaryCtaClass} px-8 py-4 text-base`}>
                <span>{t.heroCta}</span>
                <ArrowRight className="h-5 w-5" />
              </a>
              <p className="mt-3 font-mono text-xs text-[#6E7A74]">{t.heroTrustLine}</p>
            </div>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <div className="flex -space-x-2.5">
                {['KN', 'AD', 'SL', 'IB'].map((initials, idx) => (
                  <span
                    key={initials}
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#F4F1EA] font-mono text-xs font-bold ${
                      idx % 2 === 0 ? 'bg-[#0E1512] text-[#1FD67A]' : 'bg-[#FAF8F4] text-[#0E1512]'
                    }`}
                  >
                    {initials}
                  </span>
                ))}
                <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#F4F1EA] bg-[#1FD67A] font-mono text-xs font-bold text-[#0E1512]">
                  +
                </span>
              </div>
              <p className="font-mono text-xs font-bold text-[#0E1512]">{t.ratingLabel}</p>
            </div>
          </div>

          {/* Mockup Dashboard */}
          <div className="mx-auto mt-12 max-w-6xl">
            <div className={`${cardClass} overflow-hidden rounded-[24px]`}>
              <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-[#E3DDD2]" />
                  <span className="h-3 w-3 rounded-full bg-[#E3DDD2]" />
                  <span className="h-3 w-3 rounded-full bg-[#1FD67A]" />
                </div>
                <div className="hidden rounded-[10px] border border-[#E3DDD2] bg-white px-4 py-1 font-mono text-xs text-[#4A5550] sm:block">
                  app.syncrolum.com/app/network-marketing
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#1FD67A]" />
                  <span className="font-mono text-[11px] font-semibold text-[#0B5D35]">
                    {currentLocaleMeta.shortLabel} · MOBILE MONEY
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12">
                <aside className="hidden border-e border-[#E3DDD2] bg-[#F9F7F2] p-4 lg:col-span-3 lg:block">
                  <p className="px-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                    MODULES ACTIFS
                  </p>
                  <div className="mt-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between rounded-[10px] bg-[#1FD67A]/15 px-3 py-2 font-semibold text-[#0B5D35]">
                      <span>Marketing de Réseau</span>
                      <span className="font-mono text-[10px]">12</span>
                    </div>
                    {[
                      'CRM & Kanban Leads',
                      'Tunnels & Share Funnels',
                      'Portefeuille & Retraits',
                      'Sous-comptes Agence',
                    ].map((m) => (
                      <div key={m} className="rounded-[10px] px-3 py-2 font-medium text-[#4A5550]">
                        {m}
                      </div>
                    ))}
                  </div>

                  <div className={`${darkPanelClass} mt-6 rounded-[16px] p-4`}>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#1FD67A]">
                      RANG ACTUEL
                    </p>
                    <p className="mt-1 text-base font-bold text-white">Directeur Rubis</p>
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-[#9AA6A0]">
                      45 200 BV / 50 000 BV
                    </p>
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#151F1B]">
                      <div className="h-full w-4/5 rounded-full bg-[#1FD67A]" />
                    </div>
                  </div>
                </aside>

                <div className="p-5 sm:p-6 lg:col-span-9">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {[
                      {
                        label: 'VOLUME GROUPE',
                        value: '45 200 BV',
                        chip: '+18 %',
                        chipBg: 'bg-[#1FD67A]/15 text-[#0B5D35]',
                      },
                      {
                        label: 'COMMISSIONS MOIS',
                        value: '$590',
                        chip: 'Wave / OM',
                        chipBg: 'bg-[#1FD67A]/15 text-[#0B5D35]',
                      },
                      {
                        label: 'DOWNLINE ACTIVE',
                        value: '148',
                        chip: '112 actifs',
                        chipBg: 'bg-white border border-[#E3DDD2] text-[#4A5550]',
                      },
                    ].map((k) => (
                      <div
                        key={k.label}
                        className="rounded-[16px] border border-[#E3DDD2] bg-[#FAF8F4] p-4"
                      >
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                          {k.label}
                        </span>
                        <div className="mt-1.5 flex items-baseline justify-between">
                          <span className="font-mono text-2xl font-bold tabular-nums text-[#0E1512]">
                            {k.value}
                          </span>
                          <span
                            className={`rounded-[10px] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${k.chipBg}`}
                          >
                            {k.chip}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 rounded-[16px] border border-[#E3DDD2] bg-white p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#0E1512]">
                        Progression des volumes &amp; conversions (30 derniers jours)
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#0B5D35]">
                        TEMPS RÉEL
                      </span>
                    </div>
                    <svg
                      viewBox="0 0 600 165"
                      className="h-36 w-full sm:h-44"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      role="img"
                      aria-label="Graphique de croissance des volumes et conversions"
                    >
                      <defs>
                        <linearGradient id="syncChartFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#1FD67A" stopOpacity="0.28" />
                          <stop offset="100%" stopColor="#1FD67A" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <line
                        x1="0"
                        y1="35"
                        x2="600"
                        y2="35"
                        stroke="#E3DDD2"
                        strokeDasharray="4 4"
                      />
                      <line
                        x1="0"
                        y1="82"
                        x2="600"
                        y2="82"
                        stroke="#E3DDD2"
                        strokeDasharray="4 4"
                      />
                      <line
                        x1="0"
                        y1="128"
                        x2="600"
                        y2="128"
                        stroke="#E3DDD2"
                        strokeDasharray="4 4"
                      />
                      <path
                        d="M0 138 C 75 130, 120 112, 185 98 C 250 84, 295 102, 360 66 C 420 32, 475 48, 530 24 C 560 12, 582 15, 600 11 L 600 165 L 0 165 Z"
                        fill="url(#syncChartFill)"
                      />
                      <path
                        d="M0 138 C 75 130, 120 112, 185 98 C 250 84, 295 102, 360 66 C 420 32, 475 48, 530 24 C 560 12, 582 15, 600 11"
                        stroke="#0B5D35"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                      <circle
                        cx="360"
                        cy="66"
                        r="5"
                        fill="#FFFFFF"
                        stroke="#0B5D35"
                        strokeWidth="2.5"
                      />
                      <circle
                        cx="530"
                        cy="24"
                        r="6"
                        fill="#1FD67A"
                        stroke="#0E1512"
                        strokeWidth="2.5"
                      />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* AVANT / APRÈS */}
        <section className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-3xl text-center">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                LE CONSTAT
              </span>
              <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0E1512] sm:text-4xl">
                Une seule plateforme à la place de cinq outils payants
              </h2>
              <p className="mt-3 text-sm text-[#4A5550] sm:text-base">
                CRM + tunnels + automatisations + paiements + sous-comptes — consolidés, pas
                empilés.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
              <div className={`${cardClass} p-6 sm:p-8`}>
                <div className="mb-6 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] font-mono text-sm font-bold text-[#4A5550]">
                    ✕
                  </span>
                  <div>
                    <h3 className="text-xl font-bold text-[#0E1512]">Avant Syncrolum</h3>
                    <p className="text-xs text-[#6E7A74]">Outils dispersés et suivi manuel</p>
                  </div>
                </div>
                <ul className="space-y-3.5 text-sm text-[#4A5550] sm:text-base">
                  {[
                    [
                      '01',
                      'Vos prospects, tunnels et paiements sont éparpillés sur plusieurs plateformes non connectées.',
                    ],
                    [
                      '02',
                      'Les calculs de volumes, rangs et commissions réseau prennent des heures sur des tableurs.',
                    ],
                    [
                      '03',
                      'Vos nouveaux partenaires mettent des semaines à reproduire vos tunnels et scripts de vente.',
                    ],
                    [
                      '04',
                      'Les encaissements Mobile Money et retraits manquent de traçabilité en temps réel.',
                    ],
                    [
                      '05',
                      'Vous cumulez des abonnements coûteux sans cloisonnement clair pour vos sous-comptes clients.',
                    ],
                  ].map(([num, text]) => (
                    <li key={num} className="flex items-start gap-3">
                      <span className="mt-1 font-mono text-xs font-bold text-[#6E7A74]">{num}</span>
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={`${darkPanelClass} p-6 sm:p-8`}>
                <div className="mb-6 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#1FD67A] font-mono text-sm font-bold text-[#0E1512]">
                    ✓
                  </span>
                  <div>
                    <h3 className="text-xl font-bold text-white">Avec Syncrolum</h3>
                    <p className="font-mono text-xs text-[#1FD67A]">
                      UN SEUL ESPACE · RAPIDE &amp; STRUCTURÉ
                    </p>
                  </div>
                </div>
                <ul className="space-y-3.5 text-sm text-[#F4F1EA]/90 sm:text-base">
                  {[
                    [
                      'Tout centralisé :',
                      'CRM, pipelines, tunnels, automatisations et réseau au même endroit.',
                    ],
                    [
                      'Pilotage MLM complet :',
                      'généalogie, 6 paliers de rangs, simulateur et suivi des primes.',
                    ],
                    [
                      'Duplication en 1 clic :',
                      'partagez vos Share Funnels et systèmes à votre équipe en toute sécurité.',
                    ],
                    [
                      'Mobile Money intégré :',
                      'Wave, Orange Money, MTN MoMo, Stripe et PayPal avec suivi des retraits.',
                    ],
                    [
                      'Multi-tenant & Multilingue :',
                      'sous-comptes cloisonnés et prise en charge FR, EN, ES, DE/ALL, AR.',
                    ],
                  ].map(([lead, rest]) => (
                    <li key={lead} className="flex items-start gap-3">
                      <span className="mt-1 font-mono text-xs font-bold text-[#1FD67A]">✓</span>
                      <span>
                        <strong className="text-white">{lead}</strong> {rest}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* COMMENT ÇA MARCHE */}
        <section id="comment-ca-marche" className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                MISE EN ROUTE
              </span>
              <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0E1512] sm:text-4xl">
                Comment lancer votre système en 3 étapes simples
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                {
                  step: 'ÉTAPE 01',
                  eta: '~ 2 MIN',
                  boxTitle: 'Organisation & Langue (FR par défaut)',
                  boxDesc: 'Espace principal prêt avec permissions par rôle, langue et modules.',
                  title: '1. Créez votre organisation',
                  desc: 'Paramétrez votre espace principal, vos membres ou sous-comptes clients avec isolation stricte.',
                },
                {
                  step: 'ÉTAPE 02',
                  eta: '1 CLIC',
                  boxTitle: 'Share Funnels & Scripts',
                  boxDesc: "Clonez des tunnels prêts à l'emploi et activez vos relances.",
                  title: '2. Clonez & dupliquez vos tunnels',
                  desc: 'Déployez des tunnels de recrutement ou de vente et partagez votre code à votre équipe.',
                },
                {
                  step: 'ÉTAPE 03',
                  eta: 'TEMPS RÉEL',
                  boxTitle: 'Encaissements & Portefeuille',
                  boxDesc: 'Suivez prospects, commissions, volumes BV et retraits.',
                  title: '3. Encaissez & suivez votre croissance',
                  desc: 'Pilotez vos encaissements en temps réel via Mobile Money, carte bancaire ou PayPal.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className={`${cardClass} p-6 transition hover:-translate-y-0.5`}
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="rounded-[10px] bg-[#1FD67A]/15 px-3 py-1 font-mono text-xs font-bold text-[#0B5D35]">
                      {item.step}
                    </span>
                    <span className="font-mono text-xs text-[#6E7A74]">{item.eta}</span>
                  </div>
                  <div className="mb-5 flex h-32 flex-col justify-center rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-4">
                    <p className="font-mono text-[11px] font-semibold text-[#0E1512]">
                      {item.boxTitle}
                    </p>
                    <p className="mt-1 text-xs text-[#4A5550]">{item.boxDesc}</p>
                  </div>
                  <h3 className="text-lg font-bold text-[#0E1512]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4A5550]">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* DÉMO VIDÉO */}
        <section className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
              APERÇU PRODUIT
            </span>
            <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0E1512] sm:text-4xl">
              Découvrez Syncrolum en action en 2 min 30
            </h2>

            <div className="mx-auto mt-9 max-w-3xl">
              <div
                onClick={() => setDemoOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setDemoOpen(true);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Lancer la démonstration vidéo de Syncrolum en 2 minutes 30"
                className={`${darkPanelClass} group relative aspect-video w-full cursor-pointer overflow-hidden text-start`}
              >
                <div className="flex h-full flex-col justify-between p-6 sm:p-8">
                  <div className="flex items-center justify-between">
                    <span className="rounded-[10px] border border-[#1F2B26] bg-[#151F1B] px-3 py-1 font-mono text-[11px] font-semibold text-[#1FD67A]">
                      DÉMO GUIDÉE · 02:30
                    </span>
                    <span className="font-mono text-xs text-[#9AA6A0]">CRM · RÉSEAU · MOMO</span>
                  </div>

                  <div className="flex flex-col items-center justify-center text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1FD67A] text-[#0E1512] shadow-[0_10px_26px_-6px_rgba(31,214,122,0.35)] transition-transform duration-200 group-hover:scale-105 sm:h-20 sm:w-20">
                      <Play className="ms-1 h-7 w-7 fill-current sm:h-8 sm:w-8" />
                    </div>
                    <p className="mt-4 text-sm font-bold text-white sm:text-base">
                      Lancer la visite interactive de la plateforme
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#1F2B26] pt-3 font-mono text-[11px] text-[#9AA6A0]">
                    <span>01. Pipeline &amp; Leads</span>
                    <span>02. Share Funnels &amp; Rangs</span>
                    <span>03. Portefeuille &amp; Retraits</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* BENTO GRID */}
        <section id="fonctionnalites" className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                ARCHITECTURE MÉTIER
              </span>
              <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0E1512] sm:text-4xl">
                Les piliers essentiels réunis dans un seul OS
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-12">
              <div
                className={`${cardClass} flex flex-col justify-between p-6 sm:p-7 md:col-span-7`}
              >
                <div className="mb-6 rounded-[16px] border border-[#E3DDD2] bg-[#FAF8F4] p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                      DUPLICATION &amp; 6 PALIERS
                    </span>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#0E1512]">
                      15 % MOY.
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2.5 font-mono text-xs">
                    {[
                      ['SHARE FUNNELS', '48H · BIO · EVG', 'text-[#0E1512]'],
                      ['SIMULATEUR', '6 RANGS', 'text-[#0B5D35]'],
                      ['PROSPECTION', 'SCRIPTS', 'text-[#0E1512]'],
                    ].map(([label, value, cls]) => (
                      <div
                        key={label}
                        className="rounded-[12px] border border-[#E3DDD2] bg-white p-3"
                      >
                        <p className="text-[10px] text-[#6E7A74]">{label}</p>
                        <p className={`mt-1 font-bold ${cls}`}>{value}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-[#0E1512]">
                    Marketing de Réseau &amp; Duplication d&apos;Équipe
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4A5550]">
                    Généalogie, échelle des 6 paliers, simulateur de volumes et commissions, scripts
                    d&apos;approche et tunnels prêts à cloner en un clic.
                  </p>
                </div>
              </div>

              <div
                className={`${darkPanelClass} flex flex-col justify-between p-6 sm:p-7 md:col-span-5`}
              >
                <div className="mb-6 rounded-[16px] border border-[#1F2B26] bg-[#151F1B] p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#1FD67A]">
                      PASSERELLES &amp; RETRAITS
                    </span>
                    <span className="font-mono text-xs font-bold text-white">USD · MOMO</span>
                  </div>
                  <div className="mt-3 space-y-2 font-mono text-xs">
                    <div className="flex items-center justify-between rounded-[10px] bg-[#0E1512] px-3 py-2">
                      <span>Wave · Orange · MTN</span>
                      <span className="text-[#1FD67A]">ACTIF</span>
                    </div>
                    <div className="flex items-center justify-between rounded-[10px] bg-[#0E1512] px-3 py-2">
                      <span>Stripe · PayPal</span>
                      <span className="text-[#9AA6A0]">GLOBAL</span>
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">
                    Encaissements Mobile Money &amp; Retraits
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#9AA6A0]">
                    Acceptez Wave, Orange Money, MTN MoMo, carte et PayPal avec suivi du
                    portefeuille et des retraits.
                  </p>
                </div>
              </div>

              <div
                className={`${cardClass} flex flex-col justify-between p-6 sm:p-7 md:col-span-6`}
              >
                <div className="mb-6 rounded-[16px] border border-[#E3DDD2] bg-[#FAF8F4] p-4">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    {SUPPORTED_LOCALES.map((loc) => (
                      <button
                        key={loc.code}
                        type="button"
                        onClick={() => setLocale(loc.code)}
                        dir={loc.dir}
                        className={`rounded-[10px] px-2.5 py-1 font-semibold transition ${
                          locale === loc.code
                            ? 'border border-[#1FD67A]/50 bg-[#1FD67A]/20 text-[#0B5D35]'
                            : 'border border-[#E3DDD2] bg-white text-[#4A5550]'
                        }`}
                      >
                        {loc.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-[#0E1512]">{t.multilingualCardTitle}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4A5550]">
                    {t.multilingualCardDesc}
                  </p>
                </div>
              </div>

              <div
                className={`${cardClass} flex flex-col justify-between p-6 sm:p-7 md:col-span-6`}
              >
                <div className="mb-6 rounded-[16px] border border-[#E3DDD2] bg-[#FAF8F4] p-4">
                  <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                    {[
                      ['NOUVEAUX', '42', false],
                      ['RELANCE', '19', false],
                      ['CLOSÉS', '14', true],
                    ].map(([label, value, highlight]) => (
                      <div
                        key={label as string}
                        className={
                          highlight
                            ? 'rounded-[10px] border border-[#1FD67A]/40 bg-[#1FD67A]/15 p-2.5'
                            : 'rounded-[10px] border border-[#E3DDD2] bg-white p-2.5'
                        }
                      >
                        <p className={highlight ? 'text-[#0B5D35]' : 'text-[#6E7A74]'}>{label}</p>
                        <p
                          className={`mt-1 font-bold tabular-nums ${
                            highlight ? 'text-[#0B5D35]' : 'text-[#0E1512]'
                          }`}
                        >
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-[#0E1512]">
                    CRM Kanban &amp; Multi-Tenant Agence
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4A5550]">
                    Pilotez vos opportunités et gérez des sous-comptes cloisonnés avec contrôle
                    d&apos;accès par rôle.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STORYTELLING */}
        <section className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl">
            <div className={`${cardClass} rounded-[24px] p-6 sm:p-10 lg:p-12`}>
              <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12 md:gap-10">
                <div className="flex flex-col items-center md:col-span-5">
                  <div className={`${darkPanelClass} w-full max-w-[280px] p-6 text-center`}>
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#1FD67A] font-mono text-xl font-extrabold text-[#0E1512]">
                      KN
                    </div>
                    <p className="mt-4 text-lg font-bold text-white">Koné Noko</p>
                    <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[#1FD67A]">
                      FONDATEUR · SYNCROLUM
                    </p>
                    <p className="mt-4 border-t border-[#1F2B26] pt-4 text-xs leading-relaxed text-[#9AA6A0]">
                      Conçu depuis l&apos;expérience terrain du pilotage d&apos;équipe, du marketing
                      relationnel et du développement produit.
                    </p>
                  </div>
                </div>

                <div className="md:col-span-7">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                    POURQUOI Syncrolum
                  </span>
                  <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0E1512] sm:text-3xl">
                    Un outil né du terrain pour structurer et dupliquer sans friction
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-[#4A5550] sm:text-base">
                    Syncrolum rassemble CRM, tunnels, duplication réseau, support multilingue et
                    encaissements Mobile Money dans un socle clair, multi-tenant et orienté
                    exécution.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TARIFS */}
        <section id="tarifs" className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="text-center">
              <div className="mb-4 inline-flex items-center gap-2 rounded-[10px] border border-[#1FD67A]/40 bg-[#1FD67A]/15 px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[#0B5D35]">
                <span>{t.pricingEyebrow}</span>
              </div>

              <h2 className="text-3xl font-extrabold tracking-tight text-[#0E1512] sm:text-4xl lg:text-5xl">
                {t.pricingTitle}
              </h2>
              <p className="mx-auto mt-3.5 max-w-2xl text-base text-[#4A5550]">
                {t.pricingSubtitle}
              </p>

              <div className="mt-7 inline-flex items-center gap-2 rounded-[14px] border border-[#E3DDD2] bg-white p-1.5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`rounded-[10px] px-4 py-2 font-mono text-xs font-bold transition ${
                    billingCycle === 'monthly'
                      ? 'bg-[#0E1512] text-white'
                      : 'text-[#4A5550] hover:text-[#0E1512]'
                  }`}
                >
                  {t.monthlyLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('annual')}
                  className={`flex items-center gap-2 rounded-[10px] px-4 py-2 font-mono text-xs font-bold transition ${
                    billingCycle === 'annual'
                      ? 'bg-[#0E1512] text-white'
                      : 'text-[#4A5550] hover:text-[#0E1512]'
                  }`}
                >
                  <span>{t.annualLabel}</span>
                  <span className="rounded-[8px] bg-[#1FD67A]/20 px-2 py-0.5 text-[10px] text-[#0B5D35]">
                    {t.annualBadge}
                  </span>
                </button>
              </div>
            </div>

            <div className="mt-12 grid grid-cols-1 items-stretch gap-7 lg:grid-cols-3">
              {PRICING_TIERS.map((tier) => {
                const displayPrice = billingCycle === 'annual' ? tier.annualUsd : tier.monthlyUsd;
                const containerClass = tier.featured ? darkPanelClass : cardClass;
                const planCopy = getLocalizedPlanCopy(tier.id, locale);
                const tierText =
                  locale === 'fr'
                    ? { badge: tier.badge, target: tier.target }
                    : PRICING_TIER_TRANSLATIONS[locale][tier.id];

                return (
                  <div
                    key={tier.id}
                    className={`${containerClass} flex flex-col justify-between p-7 sm:p-8`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className={`text-xl font-bold ${tier.featured ? 'text-white' : 'text-[#0E1512]'}`}
                        >
                          {tier.name}
                        </h3>
                        <span
                          className={`rounded-[10px] px-3 py-1 font-mono text-[10px] font-semibold uppercase ${
                            tier.featured
                              ? 'bg-[#1FD67A]/15 text-[#1FD67A]'
                              : 'border border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550]'
                          }`}
                        >
                          {tierText.badge}
                        </span>
                      </div>

                      <p
                        className={`mt-2 text-sm ${tier.featured ? 'text-[#9AA6A0]' : 'text-[#4A5550]'}`}
                      >
                        {tierText.target}
                      </p>

                      <div className="mt-6 flex items-baseline gap-2">
                        {billingCycle === 'annual' && (
                          <span className="font-mono text-base tabular-nums text-[#6E7A74] line-through">
                            ${tier.monthlyUsd}
                          </span>
                        )}
                        <span
                          className={`font-mono text-4xl font-extrabold tabular-nums ${
                            tier.featured ? 'text-white' : 'text-[#0E1512]'
                          }`}
                        >
                          ${displayPrice}
                        </span>
                        <span
                          className={`font-mono text-xs ${tier.featured ? 'text-[#1FD67A]' : 'text-[#6E7A74]'}`}
                        >
                          {t.perMonthSuffix}
                        </span>
                      </div>

                      <ul
                        className={`mt-6 space-y-3 text-sm ${
                          tier.featured ? 'text-[#F4F1EA]/90' : 'text-[#0E1512]'
                        }`}
                      >
                        {planCopy.includesPrevious && (
                          <li className="flex items-start gap-2.5 pb-3">
                            <span
                              className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full font-mono text-[11px] font-bold ${
                                tier.featured
                                  ? 'bg-[#1FD67A] text-[#0E1512]'
                                  : 'bg-[#1FD67A]/20 text-[#0B5D35]'
                              }`}
                              aria-hidden="true"
                            >
                              ✓
                            </span>
                            <span
                              className={`font-bold ${
                                tier.featured ? 'text-white' : 'text-[#0E1512]'
                              }`}
                            >
                              {planCopy.includesPrevious}
                            </span>
                          </li>
                        )}
                        {planCopy.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5">
                            <span
                              className={`mt-0.5 font-mono font-bold ${
                                tier.featured ? 'text-[#1FD67A]' : 'text-[#0B5D35]'
                              }`}
                            >
                              ✓
                            </span>
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => openAuthModal(tier.id)}
                      className={
                        tier.featured
                          ? `${primaryCtaClass} mt-8 w-full py-3.5`
                          : 'mt-8 w-full rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] py-3.5 text-sm font-bold text-[#0E1512] transition hover:bg-[#F4F1EA]'
                      }
                    >
                      {CHOOSE_PLAN_LABEL[locale]} {tier.name} (${displayPrice}/mo)
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Tableau comparatif */}
            <div className={`${cardClass} mt-10 overflow-hidden`}>
              <div className="border-b border-[#E3DDD2] bg-[#FAF8F4] px-6 py-4">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                  COMPARATIF DES FORMULES
                </span>
                <p className="mt-1 text-sm font-bold text-[#0E1512]">
                  Ce qui est inclus dans chaque palier
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E3DDD2] bg-white text-xs font-semibold uppercase tracking-wider text-[#6E7A74]">
                      <th scope="col" className="px-6 py-3 font-mono">
                        Fonctionnalité
                      </th>
                      <th scope="col" className="px-4 py-3 font-mono text-center">
                        Starter
                      </th>
                      <th
                        scope="col"
                        className="bg-[#0E1512]/[.03] px-4 py-3 font-mono text-center text-[#0B5D35]"
                      >
                        Unlimited
                      </th>
                      <th scope="col" className="px-4 py-3 font-mono text-center">
                        Scale
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARISON_ROWS.map((row, idx) => (
                      <tr
                        key={row.label}
                        className={`border-b border-[#E3DDD2] ${idx % 2 === 0 ? 'bg-white' : 'bg-[#FAF8F4]'}`}
                      >
                        <th scope="row" className="px-6 py-3 text-[#0E1512] font-semibold">
                          {row.label}
                        </th>
                        <td className="px-4 py-3 text-center text-[#4A5550]">{row.starter}</td>
                        <td className="bg-[#0E1512]/[.03] px-4 py-3 text-center font-semibold text-[#0E1512]">
                          {row.growth}
                        </td>
                        <td className="px-4 py-3 text-center text-[#4A5550]">{row.agency}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className={`${cardClass} mt-8 p-6 text-center`}>
              <p className="font-mono text-xs font-semibold text-[#0B5D35]">{t.guaranteeLine}</p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 font-mono text-xs font-semibold text-[#0E1512]">
                {['Wave', 'Orange Money', 'MTN MoMo', 'Carte (Stripe)', 'PayPal'].map((method) => (
                  <span
                    key={method}
                    className="rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] px-3 py-1.5"
                  >
                    {method}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl">
            <div className="text-center">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                QUESTIONS FRÉQUENTES
              </span>
              <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0E1512] sm:text-4xl">
                Foire aux questions
              </h2>
            </div>

            <div className="mt-9 space-y-3">
              {FAQ_ITEMS.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="rounded-[16px] border border-[#E3DDD2] bg-white shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-4 text-start"
                    >
                      <span className="text-sm font-bold text-[#0E1512] sm:text-base">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-[#0B5D35] transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        strokeWidth={2}
                      />
                    </button>
                    {isOpen && (
                      <div className="overflow-hidden px-6 pb-4 text-sm leading-relaxed text-[#4A5550]">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* TÉMOIGNAGES */}
        <section id="temoignages" className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                RETOURS D&apos;UTILISATEURS
              </span>
              <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0E1512] sm:text-4xl">
                Ils pilotent leurs opérations et équipes avec Syncrolum
              </h2>
            </div>

            <div className="mt-12 columns-1 gap-6 space-y-6 md:columns-2 lg:columns-3">
              {TESTIMONIALS.map((item) => (
                <article key={item.name} className={`${cardClass} break-inside-avoid p-6`}>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#0E1512]">{item.name}</p>
                      <p className="font-mono text-[11px] text-[#6E7A74]">{item.role}</p>
                    </div>
                    <span
                      className={`rounded-[10px] px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                        item.accent
                          ? 'bg-[#1FD67A]/15 text-[#0B5D35]'
                          : 'border border-[#E3DDD2] bg-[#FAF8F4] text-[#0E1512]'
                      }`}
                    >
                      {item.tag}
                    </span>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-[#4A5550]">{item.quote}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* CTA FINAL */}
        <section className="px-4 pb-20 pt-8 sm:px-6 lg:px-8">
          <div
            className={`${darkPanelClass} mx-auto max-w-5xl rounded-[24px] px-6 py-14 text-center sm:px-12 sm:py-16`}
          >
            <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#1FD67A]">
              {t.finalCtaEyebrow}
            </span>
            <h2 className="mx-auto mt-3 max-w-3xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              {t.finalCtaTitle}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base text-[#9AA6A0]">{t.finalCtaSubtitle}</p>

            <div className="mt-8 flex flex-col items-center">
              <a href="#tarifs" className={`${primaryCtaClass} px-8 py-4 text-base`}>
                <span>{t.finalCtaButton}</span>
                <ArrowRight className="h-5 w-5" />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-[#E3DDD2] bg-[#F9F7F2] px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#0E1512] font-mono text-xs font-extrabold text-[#1FD67A]">
              S
            </div>
            <span className="text-sm font-bold text-[#0E1512]">Syncrolum</span>
            <span className="font-mono text-xs text-[#6E7A74]">© 2026 DIGIPROS MEDIA LLP</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-[#4A5550]">
            <Link href="/legal#cgv" className="transition hover:text-[#0E1512]">
              {t.legalCgv}
            </Link>
            <Link href="/legal#confidentialite" className="transition hover:text-[#0E1512]">
              {t.legalPrivacy}
            </Link>
            <Link href="/legal#mentions-legales" className="transition hover:text-[#0E1512]">
              {t.legalNotice}
            </Link>
            <a
              href="mailto:syncrolum@gmail.com"
              className="font-mono font-semibold text-[#0B5D35] transition hover:underline"
            >
              syncrolum@gmail.com
            </a>
          </div>
        </div>
      </footer>

      {/* MODALE DÉMO */}
      {demoOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setDemoOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1512]/80 p-4 backdrop-blur-sm"
        >
          <div className={`${darkPanelClass} relative w-full max-w-3xl overflow-hidden`}>
            <div className="flex items-center justify-between border-b border-[#1F2B26] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#1FD67A]" />
                <h3 id="demo-modal-title" className="text-sm font-bold text-white">
                  Démonstration interactive · Syncrolum (02:30)
                </h3>
              </div>
              <button
                type="button"
                aria-label="Fermer la démo"
                onClick={() => setDemoOpen(false)}
                className="rounded-[10px] px-2.5 py-1 font-mono text-xs text-[#9AA6A0] transition hover:bg-[#151F1B] hover:text-white"
              >
                FERMER
              </button>
            </div>

            <div className="flex aspect-video flex-col items-center justify-center bg-[#151F1B] p-6 text-center">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#1FD67A]">
                APERÇU STUDIO / DÉMO
              </p>
              <p className="mt-2 text-lg font-bold text-white">
                Emplacement vidéo démo Syncrolum (Loom / YouTube / MP4)
              </p>
              <div className="mt-7 w-full max-w-md">
                <div className="mb-1.5 flex justify-between font-mono text-[11px] text-[#9AA6A0]">
                  <span>{formatDemoTime(demoSeconds)}</span>
                  <span className="text-[#1FD67A]">1080P</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#0E1512]">
                  <div
                    className="h-full rounded-full bg-[#1FD67A] transition-all duration-300"
                    style={{ width: `${(demoSeconds / 150) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1F2B26] px-5 py-3.5">
              <p className="text-xs text-[#9AA6A0]">Prêt à déployer votre propre espace ?</p>
              <a
                href="#tarifs"
                onClick={() => setDemoOpen(false)}
                className={`${primaryCtaClass} px-4 py-2 text-xs`}
              >
                Voir les formules →
              </a>
            </div>
          </div>
        </div>
      )}

      {/* MODALE AUTH */}
      {actionModalType && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) setActionModalType(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="action-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1512]/80 p-4 backdrop-blur-sm"
        >
          <div
            className={`${cardClass} relative w-full max-w-md overflow-hidden p-6 text-[#0E1512]`}
          >
            {submitting && (
              <div className="absolute inset-x-0 top-0 h-1 bg-[#1FD67A]/25">
                <div className="h-full w-2/3 animate-pulse bg-[#1FD67A]" />
              </div>
            )}

            <button
              type="button"
              aria-label="Fermer"
              disabled={submitting}
              onClick={() => setActionModalType(null)}
              className="absolute end-4 top-4 rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] p-1.5 text-[#4A5550] transition hover:bg-[#F4F1EA] hover:text-[#0E1512] disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 id="action-modal-title" className="text-xl font-bold text-[#0E1512]">
              {actionModalType === 'connexion'
                ? 'Connexion à Syncrolum'
                : actionModalType === 'starter'
                  ? `Starter — $${billingCycle === 'annual' ? 23 : 29}/mo`
                  : actionModalType === 'growth'
                    ? `Unlimited / Growth — $${billingCycle === 'annual' ? 55 : 69}/mo`
                    : `Scale / SaaS Pro — $${billingCycle === 'annual' ? 103 : 129}/mo`}
            </h3>

            <p className="mt-1.5 text-sm text-[#4A5550]">
              Langue sélectionnée : <strong className="font-mono">{currentLocaleMeta.label}</strong>
            </p>

            {submitting && (
              <div
                aria-hidden="true"
                className="mt-4 h-1 w-full overflow-hidden rounded-full bg-[#E3DDD2]"
              >
                <div className="h-full w-1/3 animate-pulse rounded-full bg-[#1FD67A]" />
              </div>
            )}

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleOauthRedirect('google')}
                disabled={submitting}
                className="group flex items-center justify-center gap-2.5 rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] px-4 py-3 text-sm font-semibold text-[#0E1512] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] transition hover:bg-[#FAF8F4] disabled:cursor-not-allowed disabled:opacity-60"
                aria-label={
                  actionModalType === 'connexion'
                    ? 'Connexion avec Google'
                    : 'Continuer avec Google'
                }
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 48 48"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <path
                    fill="#4285F4"
                    d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34.1 6.2 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.4-.4-3.5z"
                  />
                  <path
                    fill="#34A853"
                    d="M6.3 14.6l6.6 4.8C14.7 15.9 19 13 24 13c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34.1 7 29.3 4.9 24 4.9c-7.7 0-14.3 4.4-17.7 10.7z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M24 44c5.2 0 9.9-2 13.5-5.3l-6.2-5.1c-2 1.5-4.6 2.4-7.3 2.4-5.3 0-9.7-3.1-11.3-7.9l-6.5 5C9.6 39.6 16.2 44 24 44z"
                  />
                  <path
                    fill="#EA4335"
                    d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.6l6.2 5.1C41.3 35.4 44 30.1 44 24c0-1.2-.1-2.4-.4-3.5z"
                  />
                </svg>
                {actionModalType === 'connexion'
                  ? 'Connexion avec Google'
                  : 'Continuer avec Google'}
              </button>

              <button
                type="button"
                onClick={() => handleOauthRedirect('facebook')}
                disabled={submitting}
                className="group flex items-center justify-center gap-2.5 rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] px-4 py-3 text-sm font-semibold text-[#0E1512] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] transition hover:bg-[#FAF8F4] disabled:cursor-not-allowed disabled:opacity-60"
                aria-label={
                  actionModalType === 'connexion'
                    ? 'Connexion avec Facebook'
                    : 'Continuer avec Facebook'
                }
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <rect width="24" height="24" rx="4" fill="#1877F2" />
                  <path
                    d="M15.3 12.75h-2.1V21h-3.3v-8.25H8.4v-2.85h1.5v-1.65c0-1.5.75-3.75 3.75-3.75l2.7.03v2.7h-1.95c-.3 0-.75.15-.75.9v1.77h2.7l-.3 2.85z"
                    fill="#FFFFFF"
                  />
                </svg>
                {actionModalType === 'connexion'
                  ? 'Connexion avec Facebook'
                  : 'Continuer avec Facebook'}
              </button>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E3DDD2]" />
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                OU
              </span>
              <div className="h-px flex-1 bg-[#E3DDD2]" />
            </div>

            <form onSubmit={handleActionSubmit} className="mt-5 space-y-4">
              {actionModalType !== 'connexion' && (
                <div>
                  <label
                    htmlFor="modal-fullname"
                    className="block text-xs font-semibold text-[#0E1512]"
                  >
                    Nom complet ou organisation
                  </label>
                  <input
                    id="modal-fullname"
                    type="text"
                    value={fullNameInput}
                    onChange={(e) => setFullNameInput(e.target.value)}
                    placeholder="Koné Noko"
                    className={`${inputClass} mt-1.5`}
                  />
                </div>
              )}

              <div>
                <label htmlFor="modal-email" className="block text-xs font-semibold text-[#0E1512]">
                  Adresse email professionnelle
                </label>
                <input
                  id="modal-email"
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="vous@organisation.com"
                  className={`${inputClass} mt-1.5`}
                />
              </div>

              <div>
                <label
                  htmlFor="modal-password"
                  className="block text-xs font-semibold text-[#0E1512]"
                >
                  Mot de passe{' '}
                  <span className="font-normal text-[#6E7A74]">(optionnel si OTP/magic link)</span>
                </label>
                <input
                  id="modal-password"
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className={`${inputClass} mt-1.5`}
                />
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`${primaryCtaClass} w-full py-3.5 disabled:cursor-not-allowed disabled:opacity-60`}
              >
                {submitting
                  ? 'Traitement en cours...'
                  : actionModalType === 'connexion'
                    ? 'Se connecter'
                    : 'Créer mon espace'}
              </button>
            </form>
            <p className="mt-3 text-center font-mono text-[11px] text-[#6E7A74]">
              GARANTIE 14 JOURS · WAVE · ORANGE MONEY · MTN MOMO · STRIPE · PAYPAL
            </p>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 end-5 z-50 rounded-[12px] border border-[#1F2B26] bg-[#0E1512] px-4 py-3 font-mono text-xs font-medium text-[#F4F1EA] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]"
        >
          ✓ {toastMessage}
        </div>
      )}
    </div>
  );
}
