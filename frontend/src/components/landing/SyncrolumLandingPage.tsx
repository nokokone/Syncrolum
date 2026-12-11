'use client';

/* =======================================================================
   V28 — Landing publique Syncrolum OS V2 (RezoFlow).

   Porté depuis le mockup HTML fourni (10 sections + 2 modales + toast)
   vers React 19 avec useState pour toutes les micro-interactions :
   - Menu burger mobile
   - FAQ accordion (1 ouvert à la fois)
   - Modale démo vidéo (progress bar + auto-tick)
   - Modale action (connexion / essentiel / pro)
   - Toast auto-hide 3,8 s

   Charte v2 stricte : palette ivoire #F4F1EA / dark #0E1512 / signature
   green #1FD67A ; typo Inter + JetBrains Mono (tabular-nums) ; zéro
   spinner rond, zéro Sparkles décoratif, radii 24/20/12/10. Icônes
   Lucide pour la nav et les chevrons.
   ======================================================================= */

import { useEffect, useState } from 'react';
import { Check, ChevronDown, Menu, Play, X, Zap } from 'lucide-react';
import {
  PLANS,
  PLATFORM_ROUTES,
  annualSavingsPct,
  buildAuthRedirect,
  getLocaleMeta,
  getPlan,
  planPrice,
  type BillingCycle,
  type PlanSlug,
  type SupportedLocale,
} from '@/lib/platformRoutes';
import { LanguageSwitcher } from './LanguageSwitcher';

interface SyncrolumLandingPageProps {
  locale: SupportedLocale | string;
}

type ActionType = 'connexion' | PlanSlug;

function appendEmailHint(url: string, email: string): string {
  if (!email) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}email=${encodeURIComponent(email)}`;
}

interface FaqItem {
  question: string;
  answer: string;
}

const FAQS: readonly FaqItem[] = [
  {
    question: "Comment fonctionne l'isolation entre organisations et sous-comptes ?",
    answer:
      "Chaque organisation (principale ou sous-compte agence) dispose d'un périmètre cloisonné et d'un contrôle d'accès par rôle (OWNER, ADMIN, MEMBER) afin que les données restent séparées.",
  },
  {
    question: 'Quels moyens de paiement sont pris en charge ?',
    answer:
      'Syncrolum intègre les solutions Mobile Money (Wave, Orange Money, MTN MoMo) ainsi que les paiements internationaux par carte et PayPal selon la configuration de votre espace.',
  },
  {
    question: 'Comment fonctionne la duplication de système et les Share Funnels ?',
    answer:
      "Les leaders et membres peuvent partager des codes de duplication ou cloner des modèles de tunnels prêts à l'emploi pour permettre à leur équipe de démarrer rapidement avec une structure éprouvée.",
  },
  {
    question: "Puis-je activer ou désactiver le module Marketing de Réseau selon l'espace ?",
    answer:
      "Oui. L'activation du module réseau est pilotée par organisation afin de s'adapter aussi bien aux structures MLM qu'aux agences ou entreprises qui n'en ont pas besoin.",
  },
  {
    question: 'Comment fonctionne la garantie de 14 jours ?',
    answer:
      "Vous disposez de 14 jours après votre commande pour tester l'environnement et demander un remboursement intégral par contact direct si la solution ne répond pas à vos besoins.",
  },
];

export function SyncrolumLandingPage({ locale }: SyncrolumLandingPageProps) {
  const localeMeta = getLocaleMeta(locale);
  const activeLocale = localeMeta.code;
  const dir = localeMeta.dir;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [faqOpen, setFaqOpen] = useState<number>(0);
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoSeconds, setDemoSeconds] = useState(0);
  const [actionOpen, setActionOpen] = useState(false);
  const [actionType, setActionType] = useState<ActionType>('growth');
  const [actionEmail, setActionEmail] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');

  // Demo video progress ticker (auto-stop à 2:30 = 150s)
  useEffect(() => {
    if (!demoOpen) {
      setDemoSeconds(0);
      return;
    }
    const id = window.setInterval(() => {
      setDemoSeconds((s) => Math.min(s + 1, 150));
    }, 1000);
    return () => window.clearInterval(id);
  }, [demoOpen]);

  // Toast auto-hide 3,8 s
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(id);
  }, [toast]);

  // ESC ferme les modales ouvertes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDemoOpen(false);
        setActionOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Body scroll lock quand modale ouverte
  useEffect(() => {
    const anyOpen = demoOpen || actionOpen;
    document.body.style.overflow = anyOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [demoOpen, actionOpen]);

  const openAction = (type: ActionType) => {
    setActionType(type);
    setActionEmail('');
    setActionOpen(true);
  };

  const handleActionSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = actionEmail.trim();
    setActionOpen(false);
    setActionEmail('');

    // Redirect vers la page d'auth existante — ne JAMAIS poster
    // directement vers /api/auth/* depuis la landing (pipeline PROTECTED :
    // CSRF double-submit, rate-limit par email, verify-email flow).
    // Les pages /login et /signup consomment ce pipeline via api().
    if (actionType === 'connexion') {
      const target = buildAuthRedirect('login', { next: PLATFORM_ROUTES.home });
      window.location.assign(appendEmailHint(target, email));
      return;
    }
    const target = buildAuthRedirect('signup', {
      plan: actionType,
      billingCycle,
      next: getPlan(actionType).defaultNextPath,
    });
    window.location.assign(appendEmailHint(target, email));
  };

  const demoMins = Math.floor(demoSeconds / 60);
  const demoSecs = String(demoSeconds % 60).padStart(2, '0');
  const demoProgressPct = (demoSeconds / 150) * 100;

  const actionCopy = (() => {
    if (actionType === 'connexion') {
      return {
        title: 'Connexion à Syncrolum OS V2',
        desc: 'Recevez un lien de connexion sécurisé directement par email.',
        submit: 'Envoyer mon lien de connexion',
      };
    }
    const plan = getPlan(actionType);
    const price = planPrice(actionType, billingCycle);
    const cycleLabel = billingCycle === 'annual' ? '/mois · facturé annuellement' : '/mois';
    return {
      title: `Offre ${plan.name} — $${price}${cycleLabel}`,
      desc: plan.target,
      submit: `Continuer avec ${plan.name} ($${price}${cycleLabel})`,
    };
  })();

  return (
    <div
      dir={dir}
      lang={activeLocale}
      className="min-h-screen bg-[#F4F1EA] font-sans text-[#0E1512] antialiased selection:bg-[#1FD67A]/25 selection:text-[#0E1512]"
    >
      {/* ===== NAVBAR STICKY ===== */}
      <header className="sticky top-0 z-40 border-b border-[#E3DDD2] bg-[#F4F1EA]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <a href="#" className="group flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[12px] border border-[#1F2B26] bg-[#0E1512] text-[#1FD67A] transition-transform group-hover:scale-105">
              <Zap className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-extrabold tracking-tight text-[#0E1512]">
                Syncrolum
              </span>
              <span className="hidden rounded-[10px] bg-[#1FD67A]/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0B5D35] sm:inline-block">
                OS V2
              </span>
            </div>
          </a>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Navigation principale">
            <a
              href="#comment-ca-marche"
              className="text-sm font-medium text-[#4A5550] transition-colors hover:text-[#0E1512]"
            >
              Comment ça marche
            </a>
            <a
              href="#fonctionnalites"
              className="text-sm font-medium text-[#4A5550] transition-colors hover:text-[#0E1512]"
            >
              Fonctionnalités
            </a>
            <a
              href="#temoignages"
              className="text-sm font-medium text-[#4A5550] transition-colors hover:text-[#0E1512]"
            >
              Témoignages
            </a>
            <a
              href="#tarifs"
              className="text-sm font-medium text-[#4A5550] transition-colors hover:text-[#0E1512]"
            >
              Tarifs
            </a>
            <a
              href="#faq"
              className="text-sm font-medium text-[#4A5550] transition-colors hover:text-[#0E1512]"
            >
              FAQ
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <LanguageSwitcher locale={activeLocale} tone="light" />
            <button
              type="button"
              onClick={() => openAction('connexion')}
              className="rounded-[12px] border border-[#E3DDD2] bg-white px-4 py-2 text-sm font-semibold text-[#0E1512] transition hover:bg-[#FAF8F4]"
            >
              Connexion
            </button>
            <a
              href="#tarifs"
              className="rounded-[12px] bg-[#1FD67A] px-4 py-2.5 text-sm font-bold text-[#0E1512] shadow-[0_10px_26px_-6px_rgba(31,214,122,0.35)] transition-colors hover:bg-[#19BE6B]"
            >
              Lancer mon espace
            </a>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <LanguageSwitcher locale={activeLocale} tone="light" />
            <button
              type="button"
              aria-label="Ouvrir le menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex items-center justify-center rounded-[12px] border border-[#E3DDD2] bg-white p-2.5 text-[#0E1512] transition hover:bg-[#FAF8F4]"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" strokeWidth={2} />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={2} />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#E3DDD2] bg-[#FAF8F4] px-4 pb-6 pt-4 md:hidden">
            <nav className="flex flex-col space-y-1.5">
              {[
                ['#comment-ca-marche', 'Comment ça marche'],
                ['#fonctionnalites', 'Fonctionnalités'],
                ['#temoignages', 'Témoignages'],
                ['#tarifs', 'Tarifs'],
                ['#faq', 'FAQ'],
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
                  openAction('connexion');
                }}
                className="w-full rounded-[12px] border border-[#E3DDD2] bg-white py-2.5 text-sm font-semibold text-[#0E1512] hover:bg-[#F4F1EA]"
              >
                Connexion
              </button>
              <a
                href="#tarifs"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full rounded-[12px] bg-[#1FD67A] py-3 text-center text-sm font-bold text-[#0E1512] shadow-[0_10px_26px_-6px_rgba(31,214,122,0.35)]"
              >
                Lancer mon espace
              </a>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* ===== 1. HERO ===== */}
        <section className="px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pb-24">
          <div className="mx-auto max-w-5xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-[10px] border border-[#E3DDD2] bg-white px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
              <span className="h-2 w-2 rounded-full bg-[#1FD67A]" />
              <span>SYSTÈME D&apos;EXPLOITATION MULTI-TENANT · CRM, RÉSEAU &amp; MOBILE MONEY</span>
            </div>

            <h1 className="mx-auto max-w-4xl text-4xl font-extrabold leading-[1.1] tracking-tight text-[#0E1512] sm:text-5xl lg:text-[56px]">
              Pilotez votre croissance, votre réseau et vos paiements{' '}
              <span className="text-[#0B5D35]">en un seul espace</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#4A5550] sm:text-lg">
              Syncrolum OS V2 centralise votre CRM, vos tunnels de conversion, la duplication
              d&apos;équipe MLM et les encaissements Wave, Orange Money et MTN MoMo pour lancer
              votre activité en moins de 48 heures.
            </p>

            <ul className="mx-auto mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-sm font-semibold text-[#0E1512]">
              {[
                'Mobile Money natif (Wave, Orange, MTN)',
                "Duplication d'équipe & Share Funnels",
                'Cloisonnement strict par organisation',
              ].map((b) => (
                <li key={b} className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1FD67A]/20 text-[#0B5D35]">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                  {b}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-col items-center">
              <a
                href="#tarifs"
                className="inline-flex items-center justify-center gap-2.5 rounded-[12px] bg-[#1FD67A] px-8 py-4 text-base font-bold text-[#0E1512] shadow-[0_10px_26px_-6px_rgba(31,214,122,0.35)] transition hover:-translate-y-0.5 hover:bg-[#19BE6B]"
              >
                <span>Démarrer avec Syncrolum OS V2</span>
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </a>
              <p className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-xs text-[#6E7A74]">
                <span>✓ Mise en place rapide</span>
                <span>•</span>
                <span>✓ Agences &amp; sous-comptes inclus</span>
                <span>•</span>
                <span>✓ Garantie 14 jours</span>
              </p>
            </div>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <div className="flex -space-x-2.5">
                {[
                  ['KN', 'bg-[#0E1512] text-[#1FD67A]'],
                  ['AD', 'bg-[#FAF8F4] text-[#0E1512]'],
                  ['SL', 'bg-[#0E1512] text-white'],
                  ['IB', 'bg-[#FAF8F4] text-[#0E1512]'],
                  ['+', 'bg-[#1FD67A] text-[#0E1512]'],
                ].map(([label, cls]) => (
                  <span
                    key={label}
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#F4F1EA] font-mono text-xs font-bold ${cls}`}
                  >
                    {label}
                  </span>
                ))}
              </div>
              <div className="text-center sm:text-left">
                <p className="font-mono text-xs font-bold text-[#0E1512]">
                  4.9/5{' '}
                  <span className="font-sans font-normal text-[#4A5550]">
                    · Déjà adopté par des leaders, agences et équipes commerciales
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Mockup dashboard */}
          <div className="mx-auto mt-12 max-w-6xl">
            <div className="overflow-hidden rounded-[24px] border border-[#E3DDD2] bg-white shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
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
                    LIVE · MOBILE MONEY
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12">
                <aside className="hidden border-r border-[#E3DDD2] bg-[#F9F7F2] p-4 lg:col-span-3 lg:block">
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

                  <div className="mt-6 rounded-[16px] border border-[#1F2B26] bg-[#0E1512] p-4 text-[#F4F1EA]">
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
                        value: '355 750 FCFA',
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

        {/* ===== 2. AVANT / APRÈS ===== */}
        <section className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-3xl text-center">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                LE CONSTAT
              </span>
              <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0E1512] sm:text-4xl">
                Fini l&apos;éparpillement entre dix outils qui ralentissent votre équipe
              </h2>
              <p className="mt-3.5 text-base text-[#4A5550]">
                Comparez la gestion fragmentée avec un système d&apos;exploitation unifié conçu pour
                l&apos;exécution rapide et le suivi clair.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
              <div className="rounded-[20px] border border-[#E3DDD2] bg-white p-6 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] sm:p-8">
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
                    'Vos prospects, tunnels et paiements sont éparpillés sur plusieurs plateformes non connectées.',
                    'Les calculs de volumes, rangs et commissions réseau prennent des heures sur des tableurs.',
                    'Vos nouveaux partenaires mettent des semaines à reproduire vos tunnels et scripts de vente.',
                    'Les encaissements Mobile Money et retraits manquent de traçabilité en temps réel.',
                    'Vous cumulez des abonnements coûteux sans cloisonnement clair pour vos sous-comptes clients.',
                  ].map((line, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="mt-1 font-mono text-xs font-bold text-[#6E7A74]">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-[20px] border border-[#1F2B26] bg-[#0E1512] p-6 text-[#F4F1EA] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] sm:p-8">
                <div className="mb-6 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#1FD67A] font-mono text-sm font-bold text-[#0E1512]">
                    ✓
                  </span>
                  <div>
                    <h3 className="text-xl font-bold text-white">Avec Syncrolum OS V2</h3>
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
                      'Multi-tenant & Agence :',
                      'gérez votre organisation principale et vos sous-comptes cloisonnés.',
                    ],
                  ].map(([strong, rest], i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="mt-1 font-mono text-xs font-bold text-[#1FD67A]">✓</span>
                      <span>
                        <strong className="text-white">{strong}</strong> {rest}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <Interlude
          quote={
            <>
              « Avoir le CRM, les tunnels et le suivi Mobile Money réunis au même endroit nous a
              permis de lancer nos campagnes en{' '}
              <span className="font-semibold text-[#0B5D35]">moins de 48 heures</span>. »
            </>
          }
          author="KONE N. — FONDATEUR & LEADER RÉSEAU · ABIDJAN"
        />

        {/* ===== 3. COMMENT ÇA MARCHE ===== */}
        <section id="comment-ca-marche" className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                MISE EN ROUTE
              </span>
              <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0E1512] sm:text-4xl">
                Comment lancer votre système en 3 étapes simples
              </h2>
              <p className="mt-3.5 text-base text-[#4A5550]">
                Une architecture pensée pour aller vite dès l&apos;ouverture de votre espace.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                {
                  step: '01',
                  meta: '~ 2 MIN',
                  mockTitle: 'Organisation & Sous-comptes',
                  mockDesc:
                    'Espace principal prêt avec permissions par rôle et activation des modules.',
                  title: '1. Créez votre organisation',
                  body: 'Paramétrez votre espace principal, vos membres ou vos sous-comptes clients avec une isolation stricte des données.',
                },
                {
                  step: '02',
                  meta: '1 CLIC',
                  mockTitle: 'Share Funnels & Scripts',
                  mockDesc:
                    "Clonez des tunnels prêts à l'emploi et activez vos séquences de prospection.",
                  title: '2. Clonez & dupliquez vos tunnels',
                  body: 'Déployez des tunnels de recrutement ou de vente et partagez votre code de duplication à votre équipe.',
                },
                {
                  step: '03',
                  meta: 'TEMPS RÉEL',
                  mockTitle: 'Encaissements & Portefeuille',
                  mockDesc: 'Suivez vos prospects, commissions, volumes BV et demandes de retrait.',
                  title: '3. Encaissez & suivez votre croissance',
                  body: 'Pilotez vos ventes et commissions en temps réel via Mobile Money, carte bancaire ou PayPal.',
                },
              ].map((s) => (
                <div
                  key={s.step}
                  className="rounded-[20px] border border-[#E3DDD2] bg-white p-6 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] transition hover:-translate-y-0.5"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="rounded-[10px] bg-[#1FD67A]/15 px-3 py-1 font-mono text-xs font-bold text-[#0B5D35]">
                      ÉTAPE {s.step}
                    </span>
                    <span className="font-mono text-xs text-[#6E7A74]">{s.meta}</span>
                  </div>
                  <div className="mb-5 flex h-32 flex-col justify-center rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-4">
                    <p className="font-mono text-[11px] font-semibold text-[#0E1512]">
                      {s.mockTitle}
                    </p>
                    <p className="mt-1 text-xs text-[#4A5550]">{s.mockDesc}</p>
                  </div>
                  <h3 className="text-lg font-bold text-[#0E1512]">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4A5550]">{s.body}</p>
                </div>
              ))}
            </div>

            <div className="mt-10 flex flex-col items-center text-center">
              <a
                href="#tarifs"
                className="rounded-[12px] bg-[#1FD67A] px-8 py-4 text-base font-bold text-[#0E1512] shadow-[0_10px_26px_-6px_rgba(31,214,122,0.35)] transition hover:-translate-y-0.5 hover:bg-[#19BE6B]"
              >
                Activer mon accès Syncrolum
              </a>
              <p className="mt-3 font-mono text-xs text-[#6E7A74]">
                Interface claire · Aucune configuration complexe requise
              </p>
            </div>
          </div>
        </section>

        <Interlude
          quote="« Nos nouveaux partenaires démarrent avec les mêmes tunnels et scripts dès le premier jour, sans perdre de temps à tout reconstruire. »"
          author="MARC K. — DIRECTEUR D'ÉQUIPE & FONDATEUR D'AGENCE"
        />

        {/* ===== 4. DÉMO VIDÉO ===== */}
        <section className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
              APERÇU PRODUIT
            </span>
            <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0E1512] sm:text-4xl">
              Découvrez Syncrolum OS V2 en action en 2 min 30
            </h2>
            <p className="mx-auto mt-3.5 max-w-xl text-base text-[#4A5550]">
              Voyez comment le tableau de bord, la duplication réseau et le suivi des paiements
              s&apos;articulent au quotidien.
            </p>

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
                className="group relative aspect-video w-full cursor-pointer overflow-hidden rounded-[20px] border border-[#1F2B26] bg-[#0E1512] text-[#F4F1EA] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]"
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
                      <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" strokeWidth={0} />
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

        {/* ===== 5. BENTO GRID ===== */}
        <section id="fonctionnalites" className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                ARCHITECTURE MÉTIER
              </span>
              <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0E1512] sm:text-4xl">
                Les piliers essentiels réunis dans un seul OS
              </h2>
              <p className="mt-3.5 text-base text-[#4A5550]">
                Chaque module est conçu pour accélérer la conversion, structurer l&apos;équipe et
                sécuriser vos flux financiers.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-12">
              <BentoCard
                span="md:col-span-7"
                tone="light"
                href={buildAuthRedirect('login', { next: PLATFORM_ROUTES.networkMarketing })}
                title="Marketing de Réseau & Duplication d'Équipe"
                body="Généalogie, échelle des 6 paliers, simulateur de volumes et commissions, scripts d'approche et tunnels prêts à cloner en un clic."
                mock={
                  <>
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
                  </>
                }
              />
              <BentoCard
                span="md:col-span-5"
                tone="dark"
                href={buildAuthRedirect('login', { next: PLATFORM_ROUTES.wallet })}
                title="Encaissements Mobile Money & Retraits"
                body="Acceptez les paiements locaux (Wave, Orange Money, MTN MoMo) et internationaux avec suivi du portefeuille et demandes de retrait."
                mock={
                  <>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#1FD67A]">
                        PASSERELLES &amp; RETRAITS
                      </span>
                      <span className="font-mono text-xs font-bold text-white">XOF / USD</span>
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
                  </>
                }
              />
              <BentoCard
                span="md:col-span-5"
                tone="light"
                href={buildAuthRedirect('login', { next: PLATFORM_ROUTES.crm })}
                title="CRM & Kanban Prospects"
                body="Suivez chaque contact, opportunité et étape de conversion sur un tableau Kanban clair pour ne laisser aucun prospect sans suivi."
                mock={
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
                          className={`mt-1 font-bold tabular-nums ${highlight ? 'text-[#0B5D35]' : 'text-[#0E1512]'}`}
                        >
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>
                }
              />
              <BentoCard
                span="md:col-span-7"
                tone="light"
                href={buildAuthRedirect('login', { next: PLATFORM_ROUTES.subAccounts })}
                title="Architecture Multi-Tenant & Mode Agence"
                body="Déployez et administrez des sous-comptes dédiés pour vos équipes ou clients avec un cloisonnement strict des données par organisation."
                mock={
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                      <span className="font-semibold text-[#0E1512]">ORGANISATION PRINCIPALE</span>
                      <span className="rounded-[10px] border border-[#E3DDD2] bg-white px-2.5 py-1 text-[11px] text-[#4A5550]">
                        SOUS-COMPTES CLOISONNÉS
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs text-[#4A5550]">
                      Chaque espace dispose de ses propres membres, rôles et paramètres afin de
                      gérer votre propre activité ou celle de vos clients en toute sécurité.
                    </p>
                  </>
                }
              />

              <BentoCard
                span="md:col-span-12"
                tone="light"
                title="Interface & Tunnels Multilingues"
                body="Basculez instantanément votre espace entre Français, Anglais, Espagnol, Allemand et Arabe (avec support RTL complet). Prospectez vos équipes internationales dans leur langue sans recréer un tunnel par pays."
                mock={
                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px] sm:grid-cols-5">
                    {[
                      ['🇫🇷', 'FR', 'Défaut', true],
                      ['🇬🇧', 'EN', 'English', false],
                      ['🇪🇸', 'ES', 'Español', false],
                      ['🇩🇪', 'DE', 'Deutsch', false],
                      ['🇸🇦', 'AR', 'العربية · RTL', false],
                    ].map(([flag, code, native, isDefault]) => (
                      <div
                        key={code as string}
                        dir={code === 'AR' ? 'rtl' : 'ltr'}
                        className={`rounded-[10px] border p-2.5 text-center ${
                          isDefault
                            ? 'border-[#1FD67A]/40 bg-[#1FD67A]/15'
                            : 'border-[#E3DDD2] bg-white'
                        }`}
                      >
                        <p className="text-base" aria-hidden="true">
                          {flag}
                        </p>
                        <p
                          className={`mt-1 font-bold ${isDefault ? 'text-[#0B5D35]' : 'text-[#0E1512]'}`}
                        >
                          {code}
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#6E7A74]">{native}</p>
                      </div>
                    ))}
                  </div>
                }
              />
            </div>
          </div>
        </section>

        <Interlude
          quote="« Les encaissements via Wave et Orange Money s'intègrent naturellement au parcours client, ce qui réduit nettement les abandons au paiement. »"
          author="AMINA T. — ENTREPRENEURE E-COMMERCE & RÉSEAU"
        />

        {/* ===== 6. STORYTELLING FONDATEUR ===== */}
        <section className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl">
            <div className="rounded-[24px] border border-[#E3DDD2] bg-white p-6 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] sm:p-10 lg:p-12">
              <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12 md:gap-10">
                <div className="flex flex-col items-center md:col-span-5">
                  <div className="w-full max-w-[280px] rounded-[20px] border border-[#1F2B26] bg-[#0E1512] p-6 text-center text-[#F4F1EA]">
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
                    POURQUOI SYNCROLUM OS V2
                  </span>
                  <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0E1512] sm:text-3xl">
                    Un outil né du terrain pour structurer et dupliquer sans friction
                  </h2>
                  <div className="mt-4 space-y-3.5 text-sm leading-relaxed text-[#4A5550] sm:text-base">
                    <p>
                      En développant des équipes, des campagnes et des projets numériques, le même
                      constat revenait sans cesse : trop d&apos;outils séparés, des suivis manuels
                      chronophages et des moyens de paiement mal adaptés aux réalités locales.
                    </p>
                    <p>
                      Les solutions génériques obligeaient souvent à multiplier les abonnements ou à
                      bricoler des passerelles complexes entre tunnels, prospects, commissions et
                      encaissements Mobile Money.
                    </p>
                    <p>
                      Syncrolum OS V2 a été conçu pour rassembler l&apos;essentiel dans un socle
                      clair, multi-tenant et orienté exécution — afin que chaque leader,
                      entrepreneur ou agence puisse lancer, suivre et dupliquer son activité
                      efficacement.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <Interlude
          quote="« Avoir une vision nette des volumes, des filleuls et des retraits sur un seul écran change la façon dont on anime une équipe au quotidien. »"
          author="IBRAHIM B. — LEADER RÉSEAU & ENTREPRENEUR"
        />

        {/* ===== 7. TARIFS ===== */}
        <section id="tarifs" className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="text-center">
              <div className="mb-4 inline-flex items-center gap-2 rounded-[10px] border border-[#1FD67A]/40 bg-[#1FD67A]/15 px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[#0B5D35]">
                <span>FORMULES · USD · PAIEMENT MOBILE MONEY &amp; CARTE</span>
              </div>
              <h2 className="text-3xl font-extrabold tracking-tight text-[#0E1512] sm:text-4xl lg:text-5xl">
                Choisissez la formule adaptée à votre rythme
              </h2>
              <p className="mx-auto mt-3.5 max-w-xl text-base text-[#4A5550]">
                Facturation en <strong className="text-[#0E1512]">dollars américains ($)</strong>{' '}
                pour stabiliser la valeur face aux fluctuations monétaires — règlement local Wave,
                Orange Money, MTN MoMo ou international Stripe / PayPal.
              </p>

              {/* Toggle Mensuel / Annuel */}
              <div
                className="mt-7 inline-flex items-center gap-1 rounded-[12px] border border-[#E3DDD2] bg-white p-1 font-mono text-xs font-semibold"
                role="tablist"
                aria-label="Cycle de facturation"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={billingCycle === 'monthly'}
                  onClick={() => setBillingCycle('monthly')}
                  className={`rounded-[10px] px-4 py-2 transition ${
                    billingCycle === 'monthly'
                      ? 'bg-[#0E1512] text-[#F4F1EA]'
                      : 'text-[#4A5550] hover:text-[#0E1512]'
                  }`}
                >
                  MENSUEL
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={billingCycle === 'annual'}
                  onClick={() => setBillingCycle('annual')}
                  className={`flex items-center gap-2 rounded-[10px] px-4 py-2 transition ${
                    billingCycle === 'annual'
                      ? 'bg-[#0E1512] text-[#F4F1EA]'
                      : 'text-[#4A5550] hover:text-[#0E1512]'
                  }`}
                >
                  ANNUEL
                  <span className="rounded-[6px] bg-[#1FD67A]/20 px-1.5 py-0.5 text-[10px] text-[#0B5D35] tabular-nums">
                    −{annualSavingsPct('growth')}%
                  </span>
                </button>
              </div>
            </div>

            {/* 3 cartes */}
            <div className="mt-10 grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
              {PLANS.map((plan) => {
                const price = planPrice(plan.id, billingCycle);
                const strike = billingCycle === 'annual' ? plan.monthlyPriceUsd : null;
                const isDark = plan.featured;
                return (
                  <div
                    key={plan.id}
                    className={`flex flex-col justify-between rounded-[20px] p-6 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] sm:p-7 ${
                      isDark
                        ? 'border border-[#1F2B26] bg-[#0E1512] text-[#F4F1EA]'
                        : 'border border-[#E3DDD2] bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className={`text-xl font-bold ${
                            isDark ? 'text-white' : 'text-[#0E1512]'
                          }`}
                        >
                          {plan.name}
                        </h3>
                        <span
                          className={`rounded-[10px] px-3 py-1 font-mono text-[11px] font-semibold ${
                            isDark
                              ? 'bg-[#1FD67A]/15 text-[#1FD67A]'
                              : 'border border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550]'
                          }`}
                        >
                          {plan.featured ? 'RECOMMANDÉ' : plan.tagline.toUpperCase()}
                        </span>
                      </div>
                      <p className={`mt-2 text-sm ${isDark ? 'text-[#9AA6A0]' : 'text-[#4A5550]'}`}>
                        {plan.target}
                      </p>
                      <div className="mt-6 flex items-baseline gap-2.5">
                        {strike !== null && (
                          <span className="font-mono text-base tabular-nums text-[#6E7A74] line-through">
                            ${strike}
                          </span>
                        )}
                        <span
                          className={`font-mono text-4xl font-extrabold tabular-nums ${
                            isDark ? 'text-white' : 'text-[#0E1512]'
                          }`}
                        >
                          ${price}
                        </span>
                        <span
                          className={`font-mono text-xs ${
                            isDark ? 'text-[#1FD67A]' : 'text-[#6E7A74]'
                          }`}
                        >
                          /MOIS
                        </span>
                      </div>
                      {billingCycle === 'annual' && (
                        <p
                          className={`mt-1 font-mono text-[11px] ${
                            isDark ? 'text-[#9AA6A0]' : 'text-[#6E7A74]'
                          }`}
                        >
                          Facturé annuellement · ${price * 12}/an
                        </p>
                      )}
                      <ul
                        className={`mt-6 space-y-3 text-sm ${
                          isDark ? 'text-[#F4F1EA]/90' : 'text-[#0E1512]'
                        }`}
                      >
                        {plan.features.map((f, i) => (
                          <li key={f} className="flex items-start gap-2.5">
                            <span
                              className={`mt-0.5 font-mono font-bold ${
                                isDark ? 'text-[#1FD67A]' : 'text-[#0B5D35]'
                              }`}
                            >
                              ✓
                            </span>
                            {i === 0 && plan.featured ? (
                              <strong className="text-white">{f}</strong>
                            ) : (
                              <span>{f}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => openAction(plan.id)}
                      className={`mt-8 w-full rounded-[12px] py-3.5 text-sm font-bold transition ${
                        isDark
                          ? 'bg-[#1FD67A] py-4 text-[#0E1512] shadow-[0_10px_26px_-6px_rgba(31,214,122,0.35)] hover:-translate-y-0.5 hover:bg-[#19BE6B]'
                          : 'border border-[#E3DDD2] bg-[#FAF8F4] text-[#0E1512] hover:bg-[#F4F1EA]'
                      }`}
                    >
                      Choisir {plan.name}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Tableau comparatif */}
            <div className="mt-10 overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-white shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
              <div className="border-b border-[#E3DDD2] bg-[#FAF8F4] px-6 py-4">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                  COMPARATIF RAPIDE · 3 PALIERS
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#E3DDD2] text-left font-mono text-[11px] font-semibold uppercase tracking-wider text-[#6E7A74]">
                      <th scope="col" className="px-6 py-3">
                        Fonctionnalité
                      </th>
                      {PLANS.map((p) => (
                        <th
                          key={p.id}
                          scope="col"
                          className={`px-4 py-3 text-center ${
                            p.featured ? 'bg-[#1FD67A]/10 text-[#0B5D35]' : ''
                          }`}
                        >
                          {p.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3DDD2] text-[#4A5550]">
                    {(
                      [
                        ['Organisations', 'organizations'],
                        ['CRM & pipelines', 'crm'],
                        ['Marketing de Réseau', 'network'],
                        ['Automatisations', 'automations'],
                        ['Sous-comptes agence', 'subAccounts'],
                        ['Support', 'support'],
                      ] as const
                    ).map(([label, key]) => (
                      <tr key={key}>
                        <th
                          scope="row"
                          className="px-6 py-3 text-left font-semibold text-[#0E1512]"
                        >
                          {label}
                        </th>
                        {PLANS.map((p) => (
                          <td
                            key={p.id}
                            className={`px-4 py-3 text-center font-mono text-xs tabular-nums ${
                              p.featured ? 'bg-[#1FD67A]/5 text-[#0B5D35]' : ''
                            }`}
                          >
                            {p.comparison[key]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bandeau garantie + moyens de paiement */}
            <div className="mt-8 rounded-[20px] border border-[#E3DDD2] bg-white p-6 text-center shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
              <p className="font-mono text-xs font-semibold text-[#0B5D35]">
                ✓ GARANTIE SATISFAIT OU REMBOURSÉ 14 JOURS · PAIEMENT SÉCURISÉ · USD STABLE
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 font-mono text-xs font-semibold text-[#0E1512]">
                {['Wave', 'Orange Money', 'MTN MoMo', 'Carte (Stripe)', 'PayPal'].map((p) => (
                  <span
                    key={p}
                    className="rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] px-3 py-1.5"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <Interlude
          quote="« La duplication des tunnels et le suivi des volumes d'équipe nous font gagner un temps précieux chaque semaine. »"
          author="CLAIRE D. — RESPONSABLE DÉVELOPPEMENT & CAMPAGNES"
        />

        {/* ===== 8. FAQ ===== */}
        <section id="faq" className="px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl">
            <div className="text-center">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                QUESTIONS FRÉQUENTES
              </span>
              <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#0E1512] sm:text-4xl">
                Foire aux questions
              </h2>
              <p className="mt-3 text-base text-[#4A5550]">
                Les réponses directes sur l&apos;organisation, le réseau, les paiements et les
                sous-comptes.
              </p>
            </div>

            <div className="mt-9 space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = faqOpen === idx;
                return (
                  <div
                    key={item.question}
                    className="rounded-[16px] border border-[#E3DDD2] bg-white shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setFaqOpen(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                    >
                      <span className="text-sm font-bold text-[#0E1512] sm:text-base">
                        {item.question}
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
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===== 9. WALL OF LOVE ===== */}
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
              {[
                [
                  'Yannick B.',
                  'LEADER RÉSEAU · ABIDJAN',
                  'RÉSEAU',
                  'bg-[#1FD67A]/15 text-[#0B5D35]',
                  "La visibilité sur les volumes de branche, les rangs et les Share Funnels simplifie énormément l'accompagnement des nouveaux partenaires.",
                ],
                [
                  'Sonia K.',
                  "FONDATRICE D'AGENCE",
                  'AGENCE',
                  'bg-[#FAF8F4] text-[#0E1512] border border-[#E3DDD2]',
                  'Gérer plusieurs sous-comptes clients avec des données cloisonnées nous évite toute confusion entre les campagnes et les pipelines.',
                ],
                [
                  'Moussa D.',
                  'E-COMMERÇANT · DAKAR',
                  'PAIEMENTS',
                  'bg-[#1FD67A]/15 text-[#0B5D35]',
                  "Le suivi des encaissements Mobile Money et des retraits depuis un seul portefeuille est clair et rassurant pour l'équipe.",
                ],
                [
                  'Élodie T.',
                  'CONSULTANTE & FORMATRICE',
                  'CRM',
                  'bg-[#FAF8F4] text-[#0E1512] border border-[#E3DDD2]',
                  "Les colonnes Kanban permettent de voir d'un coup d'œil où en est chaque prospect et quelle relance déclencher aujourd'hui.",
                ],
                [
                  'Karim O.',
                  'DÉVELOPPEUR PARTENAIRE',
                  'STACK',
                  'bg-[#1FD67A]/15 text-[#0B5D35]',
                  "Une base Next.js, TypeScript et PostgreSQL structurée qui permet d'itérer proprement sur les besoins métier.",
                ],
                [
                  'Fatoumata S.',
                  'ENTREPRENEURE · BAMAKO',
                  'DUPLICATION',
                  'bg-[#FAF8F4] text-[#0E1512] border border-[#E3DDD2]',
                  "Les scripts d'approche et le simulateur de projection aident les nouveaux membres à se fixer des objectifs concrets dès leur arrivée.",
                ],
              ].map(([name, role, tag, tagCls, body]) => (
                <article
                  key={name}
                  className="break-inside-avoid rounded-[20px] border border-[#E3DDD2] bg-white p-6 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-[#0E1512]">{name}</p>
                      <p className="font-mono text-[11px] text-[#6E7A74]">{role}</p>
                    </div>
                    <span
                      className={`rounded-[10px] px-2.5 py-0.5 font-mono text-[10px] font-semibold ${tagCls}`}
                    >
                      {tag}
                    </span>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-[#4A5550]">{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ===== 10. CTA FINAL ===== */}
        <section className="px-4 pb-20 pt-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl rounded-[24px] border border-[#1F2B26] bg-[#0E1512] px-6 py-14 text-center text-[#F4F1EA] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] sm:px-12 sm:py-16">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#1FD67A]">
              PRÊT À DÉMARRER
            </span>
            <h2 className="mx-auto mt-3 max-w-3xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Centralisez vos opérations et accélérez votre réseau dès aujourd&apos;hui
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base text-[#9AA6A0]">
              Déployez votre espace Syncrolum OS V2 avec CRM, duplication réseau, tunnels et
              encaissements Mobile Money.
            </p>
            <div className="mt-8 flex flex-col items-center">
              <a
                href="#tarifs"
                className="inline-flex items-center gap-2.5 rounded-[12px] bg-[#1FD67A] px-8 py-4 text-base font-bold text-[#0E1512] shadow-[0_10px_26px_-6px_rgba(31,214,122,0.35)] transition hover:-translate-y-0.5 hover:bg-[#19BE6B]"
              >
                <span>Accéder aux formules Syncrolum</span>
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </a>
              <p className="mt-3.5 font-mono text-xs text-[#9AA6A0]">
                Garantie 14 jours · Multi-tenant sécurisé · Mobile Money &amp; cartes
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E3DDD2] bg-[#F9F7F2] px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#0E1512] text-[#1FD67A]">
              <Zap className="h-4 w-4" strokeWidth={2.2} />
            </div>
            <span className="text-sm font-bold text-[#0E1512]">Syncrolum OS V2</span>
            <span className="font-mono text-xs text-[#6E7A74]">© 2026</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-[#4A5550]">
            <a href="/legal#cgv" className="transition hover:text-[#0E1512]">
              CGV
            </a>
            <a href="/legal#confidentialite" className="transition hover:text-[#0E1512]">
              Confidentialité
            </a>
            <a href="/legal#mentions-legales" className="transition hover:text-[#0E1512]">
              Mentions légales
            </a>
            <a
              href="mailto:konenoko83@gmail.com"
              className="font-mono font-semibold text-[#0B5D35] transition hover:underline"
            >
              konenoko83@gmail.com
            </a>
          </div>
        </div>
      </footer>

      {/* ===== MODALE DÉMO ===== */}
      {demoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1512]/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-modal-title"
          onClick={() => setDemoOpen(false)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-[20px] border border-[#1F2B26] bg-[#0E1512] text-[#F4F1EA] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#1F2B26] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#1FD67A]" />
                <h3 id="demo-modal-title" className="text-sm font-bold text-white">
                  Démonstration interactive · Syncrolum OS V2 (02:30)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDemoOpen(false)}
                aria-label="Fermer la démo"
                className="rounded-[10px] px-2.5 py-1 font-mono text-xs text-[#9AA6A0] transition hover:bg-[#151F1B] hover:text-white"
              >
                FERMER
              </button>
            </div>
            <div className="flex aspect-video flex-col items-center justify-center bg-[#151F1B] p-6 text-center">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#1FD67A]">
                APERÇU STUDIO / DÉMO
              </p>
              <p className="mt-2 text-lg font-bold text-white">Emplacement vidéo démo Syncrolum</p>
              <p className="mt-2 max-w-md text-xs text-[#9AA6A0] sm:text-sm">
                Intégrez ici votre lecteur vidéo ou capture produit pour présenter le CRM, la
                duplication réseau et les paiements Mobile Money.
              </p>
              <div className="mt-7 w-full max-w-md">
                <div className="mb-1.5 flex justify-between font-mono text-[11px] text-[#9AA6A0]">
                  <span>
                    {demoMins}:{demoSecs} / 2:30
                  </span>
                  <span className="text-[#1FD67A]">1080P</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#0E1512]">
                  <div
                    className="h-full rounded-full bg-[#1FD67A] transition-all duration-300"
                    style={{ width: `${demoProgressPct}%` }}
                  />
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1F2B26] px-5 py-3.5">
              <p className="text-xs text-[#9AA6A0]">Prêt à déployer votre propre espace ?</p>
              <a
                href="#tarifs"
                onClick={() => setDemoOpen(false)}
                className="rounded-[12px] bg-[#1FD67A] px-4 py-2 text-xs font-bold text-[#0E1512] shadow-[0_10px_26px_-6px_rgba(31,214,122,0.35)] transition hover:bg-[#19BE6B]"
              >
                Voir les formules →
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ===== MODALE ACTION ===== */}
      {actionOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1512]/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="action-modal-title"
          onClick={() => setActionOpen(false)}
        >
          <div
            className="relative w-full max-w-md rounded-[20px] border border-[#E3DDD2] bg-white p-6 text-[#0E1512] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActionOpen(false)}
              aria-label="Fermer"
              className="absolute right-4 top-4 rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] px-2.5 py-1 font-mono text-xs text-[#4A5550] transition hover:bg-[#F4F1EA] hover:text-[#0E1512]"
            >
              ✕
            </button>
            <h3 id="action-modal-title" className="text-xl font-bold text-[#0E1512]">
              {actionCopy.title}
            </h3>
            <p className="mt-1.5 text-sm text-[#4A5550]">{actionCopy.desc}</p>
            <form onSubmit={handleActionSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="modal-email" className="block text-xs font-semibold text-[#0E1512]">
                  Adresse email professionnelle
                </label>
                <input
                  id="modal-email"
                  type="email"
                  required
                  value={actionEmail}
                  onChange={(e) => setActionEmail(e.target.value)}
                  placeholder="vous@organisation.com"
                  className="mt-1.5 w-full rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] px-4 py-3 text-sm text-[#0E1512] placeholder-[#6E7A74] focus:border-[#0E1512] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-[12px] bg-[#1FD67A] py-3.5 text-sm font-bold text-[#0E1512] shadow-[0_10px_26px_-6px_rgba(31,214,122,0.35)] transition hover:-translate-y-0.5 hover:bg-[#19BE6B]"
              >
                {actionCopy.submit}
              </button>
            </form>
            <p className="mt-3 text-center font-mono text-[11px] text-[#6E7A74]">
              GARANTIE 14 JOURS · PAIEMENT SÉCURISÉ
            </p>
          </div>
        </div>
      )}

      {/* ===== TOAST ===== */}
      <div
        className={`pointer-events-none fixed bottom-5 right-5 z-50 rounded-[12px] border border-[#1F2B26] bg-[#0E1512] px-4 py-3 font-mono text-xs font-medium text-[#F4F1EA] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] transition-all duration-300 ${
          toast ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
        }`}
      >
        <span>{toast}</span>
      </div>
    </div>
  );
}

function Interlude({ quote, author }: { quote: React.ReactNode; author: string }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-4">
      <div className="border-y border-dashed border-[#E3DDD2] py-6 text-center">
        <p className="text-base font-medium italic text-[#0E1512] sm:text-lg">{quote}</p>
        <p className="mt-3 font-mono text-xs font-semibold text-[#4A5550]">{author}</p>
      </div>
    </div>
  );
}

function BentoCard({
  span,
  tone,
  title,
  body,
  mock,
  href,
}: {
  span: string;
  tone: 'light' | 'dark';
  title: string;
  body: string;
  mock: React.ReactNode;
  href?: string;
}) {
  const isDark = tone === 'dark';
  const Wrapper: 'a' | 'div' = href ? 'a' : 'div';
  const wrapperProps = href ? { href } : {};
  return (
    <Wrapper
      {...wrapperProps}
      className={`flex flex-col justify-between rounded-[20px] p-6 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] sm:p-7 ${span} ${
        isDark
          ? 'border border-[#1F2B26] bg-[#0E1512] text-[#F4F1EA]'
          : 'border border-[#E3DDD2] bg-white'
      } ${href ? 'cursor-pointer transition hover:-translate-y-0.5' : ''}`}
    >
      <div
        className={`mb-6 rounded-[16px] p-4 ${
          isDark ? 'border border-[#1F2B26] bg-[#151F1B]' : 'border border-[#E3DDD2] bg-[#FAF8F4]'
        }`}
      >
        {mock}
      </div>
      <div>
        <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-[#0E1512]'}`}>{title}</h3>
        <p
          className={`mt-2 text-sm leading-relaxed ${isDark ? 'text-[#9AA6A0]' : 'text-[#4A5550]'}`}
        >
          {body}
        </p>
      </div>
    </Wrapper>
  );
}
