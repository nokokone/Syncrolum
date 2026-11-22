'use client';

import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api';
import {
  Rocket,
  CheckCircle2,
  Circle,
  ArrowRight,
  Sparkles,
  Play,
  X,
  Smartphone,
  MessageCircle,
  CreditCard,
  MessageSquare,
  Facebook,
  Globe,
  UserPlus,
  Lock,
  Gift,
  Layers,
  Zap,
  TrendingUp,
  Share2,
  Check,
  Building2,
  ChevronRight,
} from 'lucide-react';
import type {
  LaunchpadStep,
  LaunchpadCategoryKey,
} from '@/app/api/syncrolum/launchpad/status/route';

type LaunchpadData = {
  organization: {
    id: string;
    name: string;
  };
  userName: string;
  overallProgress: {
    totalSteps: number;
    completedSteps: number;
    percentage: number;
  };
  categoryProgress: Record<
    LaunchpadCategoryKey,
    { total: number; completed: number; percentage: number }
  >;
  steps: LaunchpadStep[];
  quickConnections: {
    mobileApp: boolean;
    whatsapp: boolean;
    paymentsBictorysStripe: boolean;
    webchat: boolean;
    facebookMessenger: boolean;
    googleBusiness: boolean;
    teamInvited: boolean;
  };
  rewards: Record<
    string,
    {
      key: string;
      title: string;
      description: string;
      status: 'LOCKED' | 'UNLOCKED' | 'CLAIMED';
      unlockedAtThreshold: string;
    }
  >;
};

const CATEGORY_CONFIG: Record<
  LaunchpadCategoryKey,
  { label: string; icon: typeof Layers; description: string }
> = {
  FOUNDATIONAL: {
    label: 'Configuration de base',
    icon: Building2,
    description: 'Organisation, contacts et premières tâches',
  },
  MARKETING_LEADS: {
    label: 'Marketing & Leads',
    icon: Zap,
    description: 'Formulaires, campagnes et automatisations',
  },
  SALES_CONVERSATIONS: {
    label: 'Ventes & Conversations',
    icon: TrendingUp,
    description: 'Pipeline Kanban et prise de rendez-vous',
  },
  WEBSITE_MONETIZATION: {
    label: 'Site web & Monétisation',
    icon: Globe,
    description: 'Tunnels de vente et preuve sociale',
  },
  NETWORK_TEAM: {
    label: 'Marketing Relationnel & Équipe',
    icon: Share2,
    description: 'Plan 48h, duplication et collaborateurs',
  },
};

export function LaunchpadClient({ initialData }: { initialData: LaunchpadData }) {
  const [data, setData] = useState<LaunchpadData>(initialData);
  const [activeTab, setActiveTab] = useState<'GUIDE' | 'CONNECTIONS'>('GUIDE');
  const [selectedCategory, setSelectedCategory] = useState<LaunchpadCategoryKey>('FOUNDATIONAL');
  const [activeVideoStep, setActiveVideoStep] = useState<LaunchpadStep | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [claimingKey, setClaimingKey] = useState<string | null>(null);

  // Quick refresh helper
  const refreshStatus = async () => {
    try {
      const updated = await api<LaunchpadData>('/api/syncrolum/launchpad/status');
      setData(updated);
    } catch {
      /* silent */
    }
  };

  const handleClaimReward = async (rewardKey: string) => {
    setClaimingKey(rewardKey);
    try {
      await api('/api/syncrolum/launchpad/rewards/claim', {
        method: 'POST',
        body: { rewardKey },
      });
      await refreshStatus();
    } finally {
      setClaimingKey(null);
    }
  };

  const filteredSteps = data.steps.filter((s) => s.category === selectedCategory);
  const selectedCatMeta = CATEGORY_CONFIG[selectedCategory];
  const selectedCatProgress = data.categoryProgress[selectedCategory] || {
    total: 0,
    completed: 0,
    percentage: 0,
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* ───────── Top Navigation Tabs (GoHighLevel Style) ───────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Launchpad</h1>
          <p className="text-xs font-medium text-slate-500 mt-0.5">
            Centre de démarrage et d’activation de votre organisation « {data.organization.name} »
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('GUIDE')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition ${
              activeTab === 'GUIDE'
                ? 'bg-white text-teal-700 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Guide de démarrage
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('CONNECTIONS')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition ${
              activeTab === 'CONNECTIONS'
                ? 'bg-white text-teal-700 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Connexions rapides
          </button>
        </div>
      </div>

      {activeTab === 'GUIDE' ? (
        /* ───────── Double-Column Setup Guide View ───────── */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Categories Menu & Gamified Rewards (lg:col-span-4) */}
          <div className="lg:col-span-4 space-y-6">
            {/* 1. Category Switcher */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs">
              <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Étapes par domaine
              </p>
              <div className="space-y-1">
                {(Object.keys(CATEGORY_CONFIG) as LaunchpadCategoryKey[]).map((catKey) => {
                  const meta = CATEGORY_CONFIG[catKey];
                  const Icon = meta.icon;
                  const catProg = data.categoryProgress[catKey];
                  const isSelected = selectedCategory === catKey;

                  return (
                    <button
                      key={catKey}
                      type="button"
                      onClick={() => setSelectedCategory(catKey)}
                      className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left transition ${
                        isSelected
                          ? 'bg-teal-50/80 text-teal-900 border border-teal-200/80'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                            isSelected ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="truncate">
                          <p className="text-xs font-bold truncate">{meta.label}</p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {catProg.completed} / {catProg.total} étapes
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 flex items-center gap-1.5 ml-2">
                        {catProg.percentage === 100 ? (
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            <Check className="h-3 w-3 stroke-[3]" />
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-slate-400">
                            {catProg.percentage}%
                          </span>
                        )}
                        <ChevronRight className="h-4 w-4 text-slate-300" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Gamified Fast Track Rewards Card */}
            <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/60 to-teal-50/40 p-5 shadow-2xs">
              <div className="flex items-center gap-2 text-emerald-800">
                <Gift className="h-5 w-5 text-emerald-600" />
                <h3 className="text-sm font-bold">Accélérez vos récompenses</h3>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Débloquez des bonus exclusifs pour votre organisation en franchissant les paliers de
                démarrage.
              </p>

              <div className="mt-4 space-y-3">
                {Object.values(data.rewards).map((rew) => {
                  const isClaimed = rew.status === 'CLAIMED';
                  const isUnlocked = rew.status === 'UNLOCKED';

                  return (
                    <div
                      key={rew.key}
                      className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900">{rew.title}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{rew.description}</p>
                          <span className="inline-block mt-1 text-[10px] font-medium text-slate-400">
                            Objectif : {rew.unlockedAtThreshold}
                          </span>
                        </div>

                        <div className="shrink-0">
                          {isClaimed ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              <Check className="h-3 w-3" />
                              Réclamé
                            </span>
                          ) : isUnlocked ? (
                            <button
                              type="button"
                              onClick={() => handleClaimReward(rew.key)}
                              disabled={claimingKey === rew.key}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-[10px] font-bold shadow-2xs transition disabled:opacity-50"
                            >
                              <Sparkles className="h-3 w-3" />
                              {claimingKey === rew.key ? 'Activation…' : 'Réclamer'}
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                              <Lock className="h-3 w-3" />
                              Verrouillé
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Dynamic Welcome, Progress & Steps List (lg:col-span-8) */}
          <div className="lg:col-span-8 space-y-6">
            {/* 1. Personalized Welcome Header */}
            <div className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
                <Rocket className="h-6 w-6" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Bienvenue dans Syncrolum, {data.userName} 👋
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Suivez cette checklist interactive pour configurer votre espace, automatiser vos
                  processus et débloquer vos premières récompenses.
                </p>

                {/* Overall Progress Bar */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      Progression globale : {data.overallProgress.completedSteps} /{' '}
                      {data.overallProgress.totalSteps} étapes
                    </span>
                    <span className="font-bold text-teal-700">
                      {data.overallProgress.percentage}%
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100 border border-slate-200/80">
                    <div
                      className="h-full bg-teal-600 rounded-full transition-all duration-500"
                      style={{ width: `${data.overallProgress.percentage}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Category Context Header */}
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">{selectedCatMeta.label}</h3>
                <p className="text-xs text-slate-500">{selectedCatMeta.description}</p>
              </div>
              <span className="text-xs font-bold text-teal-700 bg-teal-50 px-3 py-1 rounded-full border border-teal-200/80">
                {selectedCatProgress.completed} / {selectedCatProgress.total} complétées (
                {selectedCatProgress.percentage}%)
              </span>
            </div>

            {/* 3. Steps List (Preserving 100% of the 10 real-time detectors) */}
            <div className="space-y-3">
              {filteredSteps.map((step) => {
                return (
                  <div
                    key={step.key}
                    className={`rounded-2xl border p-5 transition-all ${
                      step.completed
                        ? 'border-emerald-200/80 bg-emerald-50/20'
                        : 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      {/* Left: Indicator & Info */}
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="mt-0.5 shrink-0">
                          {step.completed ? (
                            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                          ) : (
                            <Circle className="h-6 w-6 text-slate-300" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4
                              className={`text-sm font-bold ${
                                step.completed ? 'text-slate-600 line-through' : 'text-slate-900'
                              }`}
                            >
                              {step.title}
                            </h4>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                step.completed
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {step.progress}%
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">{step.description}</p>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex items-center gap-2.5 shrink-0">
                        {step.videoUrl && (
                          <button
                            type="button"
                            onClick={() => setActiveVideoStep(step)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs transition"
                          >
                            <Play className="h-3.5 w-3.5 text-teal-600 fill-teal-600" />
                            <span>Tutoriel</span>
                            {step.videoDuration && (
                              <span className="text-[10px] text-slate-400">
                                ({step.videoDuration})
                              </span>
                            )}
                          </button>
                        )}

                        <Link
                          href={step.href}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition shadow-2xs ${
                            step.completed
                              ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                              : 'bg-teal-600 hover:bg-teal-700 text-white'
                          }`}
                        >
                          <span>{step.completed ? 'Revoir' : 'Commencer'}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* ───────── View 2 : Quick Connections (GoHighLevel Style) ───────── */
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
            <h2 className="text-lg font-bold text-slate-900">Connexions rapides</h2>
            <p className="mt-1 text-xs text-slate-600">
              Associez vos canaux de communication et outils de vente essentiels en 1 clic pour
              activer l’écosystème complet Syncrolum.
            </p>

            <div className="mt-6 divide-y divide-slate-100">
              {/* 1. Mobile App */}
              <div className="py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-100">
                    <Smartphone className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Application Mobile Syncrolum
                    </h4>
                    <p className="text-xs text-slate-500">
                      Installez la Progressive Web App sur votre smartphone iOS / Android.
                    </p>
                  </div>
                </div>
                <Link
                  href="/app/mobile-app"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 px-3.5 py-1.5 text-xs font-bold hover:bg-teal-100 transition shadow-2xs"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Installable</span>
                </Link>
              </div>

              {/* 2. WhatsApp Business */}
              <div className="py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">WhatsApp Business API</h4>
                    <p className="text-xs text-slate-500">
                      Diffusez vos alertes et échangez directement avec vos contacts sur WhatsApp.
                    </p>
                  </div>
                </div>
                <Link
                  href="/app/settings/channels"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition shadow-2xs ${
                    data.quickConnections.whatsapp
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-teal-600 hover:bg-teal-700 text-white'
                  }`}
                >
                  {data.quickConnections.whatsapp ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Connecté</span>
                    </>
                  ) : (
                    <span>Connecter</span>
                  )}
                </Link>
              </div>

              {/* 3. Payments Bictorys / Stripe */}
              <div className="py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 border border-sky-100">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Passerelle de Paiements (Bictorys & Stripe)
                    </h4>
                    <p className="text-xs text-slate-500">
                      Encaissez en Mobile Money (Orange, Wave, MTN, Moov) et Cartes Bancaires.
                    </p>
                  </div>
                </div>
                <Link
                  href="/app/payments"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition shadow-2xs ${
                    data.quickConnections.paymentsBictorysStripe
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-teal-600 hover:bg-teal-700 text-white'
                  }`}
                >
                  {data.quickConnections.paymentsBictorysStripe ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Actif</span>
                    </>
                  ) : (
                    <span>Configurer</span>
                  )}
                </Link>
              </div>

              {/* 4. Webchat Widget */}
              <div className="py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-100">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Widget Webchat en direct</h4>
                    <p className="text-xs text-slate-500">
                      Installez le widget de discussion instantanée sur votre site ou tunnel.
                    </p>
                  </div>
                </div>
                <Link
                  href="/app/sites"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition shadow-2xs ${
                    data.quickConnections.webchat
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-teal-600 hover:bg-teal-700 text-white'
                  }`}
                >
                  {data.quickConnections.webchat ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Disponible</span>
                    </>
                  ) : (
                    <span>Activer</span>
                  )}
                </Link>
              </div>

              {/* 5. Facebook Messenger */}
              <div className="py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 border border-blue-100">
                    <Facebook className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Facebook Messenger & Instagram
                    </h4>
                    <p className="text-xs text-slate-500">
                      Synchronisez vos pages et centralisez les conversations réseaux sociaux.
                    </p>
                  </div>
                </div>
                <Link
                  href="/app/marketing"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition shadow-2xs ${
                    data.quickConnections.facebookMessenger
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-teal-600 hover:bg-teal-700 text-white'
                  }`}
                >
                  {data.quickConnections.facebookMessenger ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Connecté</span>
                    </>
                  ) : (
                    <span>Connecter</span>
                  )}
                </Link>
              </div>

              {/* 6. Google Business Profile */}
              <div className="py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-100">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Google Business Profile</h4>
                    <p className="text-xs text-slate-500">
                      Gérez vos avis clients Google et améliorez votre réputation locale.
                    </p>
                  </div>
                </div>
                <Link
                  href="/app/reputation"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition shadow-2xs ${
                    data.quickConnections.googleBusiness
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-teal-600 hover:bg-teal-700 text-white'
                  }`}
                >
                  {data.quickConnections.googleBusiness ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Connecté</span>
                    </>
                  ) : (
                    <span>Connecter</span>
                  )}
                </Link>
              </div>

              {/* 7. Team Invitation */}
              <div className="py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-100">
                    <UserPlus className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Inviter des membres d’équipe
                    </h4>
                    <p className="text-xs text-slate-500">
                      Ajoutez des collaborateurs pour gérer vos contacts et opportunités ensemble.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInviteModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3.5 py-1.5 text-xs font-bold shadow-2xs transition"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Ajouter</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────── Video Tutorial Modal ───────── */}
      {activeVideoStep && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Play className="h-5 w-5 text-teal-600 fill-teal-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Tutoriel : {activeVideoStep.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideoStep(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative aspect-video rounded-xl bg-slate-900 flex items-center justify-center text-white overflow-hidden shadow-inner">
              <div className="text-center p-6 space-y-3">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-teal-600/90 text-white shadow-lg">
                  <Play className="h-8 w-8 ml-1 fill-white" />
                </div>
                <p className="text-sm font-semibold">{activeVideoStep.title}</p>
                <p className="text-xs text-slate-400 max-w-sm">{activeVideoStep.description}</p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-medium">
                Durée estimée : {activeVideoStep.videoDuration || '3 min'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveVideoStep(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Fermer
                </button>
                <Link
                  href={activeVideoStep.href}
                  onClick={() => setActiveVideoStep(null)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold shadow-2xs"
                >
                  <span>Appliquer maintenant</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────── Team Invitation Modal ───────── */}
      <TeamInviteModal
        open={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        onInvited={() => {
          setShowInviteModal(false);
          void refreshStatus();
        }}
      />
    </div>
  );
}

function TeamInviteModal({
  open,
  onClose,
  onInvited,
}: {
  open: boolean;
  onClose: () => void;
  onInvited: () => void;
}) {
  const [emails, setEmails] = useState<string[]>([]);
  const [inputVal, setInputVal] = useState('');
  const [role, setRole] = useState<'MEMBER' | 'ADMIN'>('MEMBER');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleAddEmail = () => {
    const val = inputVal.trim().toLowerCase();
    if (!val) return;
    if (!val.includes('@') || !val.includes('.')) {
      setError('Veuillez entrer une adresse email valide.');
      return;
    }
    if (emails.includes(val)) {
      setError('Cet email est déjà dans la liste.');
      return;
    }
    setEmails([...emails, val]);
    setInputVal('');
    setError(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddEmail();
    }
  };

  const handleRemoveEmail = (em: string) => {
    setEmails(emails.filter((e) => e !== em));
  };

  const handleSubmit = async () => {
    const allEmails = [...emails];
    if (inputVal.trim() && !allEmails.includes(inputVal.trim().toLowerCase())) {
      allEmails.push(inputVal.trim().toLowerCase());
    }
    if (allEmails.length === 0) {
      setError('Veuillez renseigner au moins une adresse email.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await api('/api/syncrolum/launchpad/invite-team', {
        method: 'POST',
        body: { emails: allEmails, role },
      });
      onInvited();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erreur lors de l’envoi des invitations.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-teal-600" />
            <h3 className="text-base font-bold text-slate-900">Inviter des équipiers</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Adresses email (séparez avec Entrée ou virgule)
            </label>
            <div className="min-h-[80px] rounded-xl border border-slate-200 p-2 focus-within:border-teal-600 bg-white space-y-1.5">
              <div className="flex flex-wrap gap-1.5">
                {emails.map((em) => (
                  <span
                    key={em}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal-50 border border-teal-200/80 px-2.5 py-1 text-xs font-semibold text-teal-800"
                  >
                    <span>{em}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveEmail(em)}
                      className="text-teal-600 hover:text-teal-900"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <input
                type="email"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  emails.length === 0
                    ? 'ex. collaborateur@syncrolum.com'
                    : 'Ajouter un autre email…'
                }
                className="w-full text-xs text-slate-800 placeholder-slate-400 outline-hidden bg-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Rôle attribué</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole('MEMBER')}
                className={`p-2.5 rounded-xl border text-left transition ${
                  role === 'MEMBER'
                    ? 'border-teal-600 bg-teal-50/70 text-teal-900 font-bold'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <p className="text-xs font-bold">Membre</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Accès CRM et messagerie</p>
              </button>
              <button
                type="button"
                onClick={() => setRole('ADMIN')}
                className={`p-2.5 rounded-xl border text-left transition ${
                  role === 'ADMIN'
                    ? 'border-teal-600 bg-teal-50/70 text-teal-900 font-bold'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <p className="text-xs font-bold">Administrateur</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Accès complet et facturation</p>
              </button>
            </div>
          </div>

          {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold shadow-2xs transition disabled:opacity-50"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>{submitting ? 'Envoi en cours…' : 'Envoyer les invitations'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
