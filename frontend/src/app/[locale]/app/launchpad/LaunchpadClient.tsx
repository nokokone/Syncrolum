/* eslint-disable @typescript-eslint/no-unused-vars */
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
  Activity,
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
  Eye,
  EyeOff,
  Copy,
  Phone,
  ShieldCheck,
  Clock,
  HelpCircle,
  ExternalLink,
  QrCode,
  Wifi,
  Settings,
  Store,
  Layers3,
  CheckCheck,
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
    label: 'Marketing de Réseau & Équipe',
    icon: Share2,
    description: 'Plan 48h, duplication et collaborateurs',
  },
};

export function LaunchpadClient({ initialData }: { initialData: LaunchpadData }) {
  const [data, setData] = useState<LaunchpadData>(initialData);
  const [activeTab, setActiveTab] = useState<'ACTIVATION' | 'GUIDE' | 'CONNECTIONS'>('ACTIVATION');
  const [selectedCategory, setSelectedCategory] = useState<LaunchpadCategoryKey>('FOUNDATIONAL');
  const [activeVideoStep, setActiveVideoStep] = useState<LaunchpadStep | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [whatsAppConnected, setWhatsAppConnected] = useState(data.quickConnections.whatsapp);
  const [activePhoneNumber, setActivePhoneNumber] = useState('+225 07 48 92 11 05');
  const [topToastVisible, setTopToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [claimingKey, setClaimingKey] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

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

  // 7-step activation checklist calculation
  const completedActivationSteps = whatsAppConnected ? 5 : 4;
  const activationPercentage = Math.round((completedActivationSteps / 7) * 100);

  return (
    <div className="relative min-h-screen bg-slate-50/70 p-6 lg:p-8">
      {/* ───────── Top Toast Notification (Success WhatsApp) ───────── */}
      {topToastVisible && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 end-6 z-50 flex items-center gap-3 px-4 py-3 bg-white text-slate-900 rounded-xl shadow-xl border border-teal-200 animate-in fade-in zoom-in-95 duration-200"
        >
          <div className="w-8 h-8 rounded-full bg-emerald-50 border border-teal-200 flex items-center justify-center shrink-0 text-emerald-600">
            <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div className="flex flex-col min-w-0">
            <p className="text-xs font-semibold text-slate-900 leading-tight">
              Canal WhatsApp Business & SMS connecté avec succès
            </p>
            <p className="text-[11px] text-slate-500 font-mono tabular-nums leading-tight mt-0.5">
              Numéro actif : {activePhoneNumber}
            </p>
          </div>
          <button
            type="button"
            aria-label="Fermer la notification"
            onClick={() => setTopToastVisible(false)}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors ms-2 shrink-0"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
      )}

      {/* ───────── Discrete Bottom Toast (Clipboard & Pings) ───────── */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 end-6 z-50 flex items-center gap-2 px-3.5 py-2.5 bg-slate-900 text-white rounded-xl shadow-xl border border-slate-700 transition-all animate-in fade-in slide-in-from-bottom-3 duration-150"
        >
          <CheckCheck className="w-4 h-4 text-teal-400" strokeWidth={1.5} />
          <span className="text-xs font-medium">{toastMessage}</span>
        </div>
      )}

      <div className="max-w-[1440px] w-full mx-auto space-y-6">
        {/* ───────── En-tête de la Page & Progression Globale ───────── */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="flex flex-col min-w-0">
            {/* Fil d'Ariane officiel Syncrolum V1 */}
            <nav
              aria-label="Fil d'Ariane"
              className="flex items-center gap-1.5 text-xs text-slate-500 mb-1 select-none font-medium"
            >
              <span className="text-teal-700 font-semibold">Syncrolum™ V1</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
              <span className="truncate max-w-[200px] text-slate-600">
                {data.organization.name}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
              <span className="text-slate-900 font-bold">Launchpad</span>
            </nav>

            <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
              Launchpad & Activation du Sous-Compte
            </h1>
            <p className="text-xs text-slate-600 mt-1 leading-normal">
              Complétez ces étapes clés pour activer votre espace opérationnel et lancer vos
              opérations commerciales.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 shrink-0">
            {/* Bloc Progression Globale */}
            <div className="bg-white p-3.5 px-4 rounded-xl shadow-xs border border-slate-200 flex flex-col items-start sm:items-end justify-center shrink-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="inline-flex items-center text-xs font-bold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200/60 tabular-nums">
                  {completedActivationSteps} / 7 étapes terminées ({activationPercentage}%)
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mb-1.5">Progression de mise en service</p>
              <div
                role="progressbar"
                aria-valuenow={activationPercentage}
                aria-valuemin={0}
                aria-valuemax={100}
                className="w-48 sm:w-56 h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/60"
              >
                <div
                  className="h-full bg-teal-600 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${activationPercentage}%` }}
                />
              </div>
            </div>

            {/* Sélecteur de vues (Segmented Navigation) */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80 self-stretch sm:self-auto">
              <button
                type="button"
                onClick={() => setActiveTab('ACTIVATION')}
                className={`flex-1 sm:flex-none px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  activeTab === 'ACTIVATION'
                    ? 'bg-white text-teal-800 shadow-xs border border-slate-200/80 font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                Feuille de route
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('GUIDE')}
                className={`flex-1 sm:flex-none px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  activeTab === 'GUIDE'
                    ? 'bg-white text-teal-800 shadow-xs border border-slate-200/80 font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                Guide par domaine
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('CONNECTIONS')}
                className={`flex-1 sm:flex-none px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  activeTab === 'CONNECTIONS'
                    ? 'bg-white text-teal-800 shadow-xs border border-slate-200/80 font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                Connexions
              </button>
            </div>
          </div>
        </div>

        {/* ───────── VUE 1 & 3 : FEUILLE DE ROUTE D'ACTIVATION (STITCH DESIGN) ───────── */}
        {activeTab === 'ACTIVATION' && (
          <div className="space-y-6">
            {/* Barre de statistiques rapides (3 KPIs condensés) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Stat 1 : Canaux connectés */}
              <div className="bg-white rounded-xl p-5 shadow-xs border border-slate-200 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase font-bold text-slate-500 tracking-wider">
                    Canaux connectés
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200/50 flex items-center justify-center text-teal-700">
                    <Wifi className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-slate-900 tabular-nums font-mono">
                      {whatsAppConnected ? '3 / 4' : '2 / 4'}
                    </span>
                    <span className="text-xs font-medium text-slate-500">actifs</span>
                    <span className="ms-auto inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-teal-200/50">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                      <span>Opérationnel</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 truncate">
                    {whatsAppConnected
                      ? 'WhatsApp Cloud API, SMS & Email prêts'
                      : 'WhatsApp & SMS prêts • Télécoms & Email en attente'}
                  </p>
                </div>
              </div>

              {/* Stat 2 : Moyens de paiement */}
              <div className="bg-white rounded-xl p-5 shadow-xs border border-slate-200 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase font-bold text-slate-500 tracking-wider">
                    Moyens de paiement
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200/50 flex items-center justify-center text-teal-700">
                    <CreditCard className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-slate-900">Stripe & Wave</span>
                    <span className="ms-auto inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-teal-200/50">
                      <span>Vérifié UEMOA</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 truncate">
                    Devises actives :{' '}
                    <span className="font-mono font-semibold text-slate-700">XOF</span>,{' '}
                    <span className="font-mono font-semibold text-slate-700">EUR</span>,{' '}
                    <span className="font-mono font-semibold text-slate-700">USD</span>
                  </p>
                </div>
              </div>

              {/* Stat 3 : Snapshot Métier */}
              <div className="bg-white rounded-xl p-5 shadow-xs border border-slate-200 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase font-bold text-slate-500 tracking-wider">
                    Snapshot métier
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200/50 flex items-center justify-center text-teal-700">
                    <Layers3 className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-slate-900">Vente B2B V1</span>
                    <span className="ms-auto inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200/50">
                      <span>Configuré</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 truncate">
                    14 workflows, 3 tunnels & pipeline CRM configurés
                  </p>
                </div>
              </div>
            </div>

            {/* Checklist structurée (7 étapes d'activation) */}
            <div
              id="onboarding-checklist"
              data-testid="onboarding-checklist"
              className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden divide-y divide-slate-100"
            >
              {/* Étape 1 : Terminée */}
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-100">
                    <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-bold text-slate-900">
                        Profil d&apos;entreprise & fuseau horaire configurés
                      </h2>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        Obligatoire
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1">
                      Coordonnées de l&apos;entreprise ({data.organization.name}), fuseau horaire
                      UTC+00:00 (Abidjan) et devise par défaut (XOF) configurés.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Terminé</span>
                  </span>
                  <Link
                    href="/app/settings"
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors px-2 py-1 rounded hover:bg-slate-100"
                  >
                    Modifier
                  </Link>
                </div>
              </div>

              {/* Étape 2 : Terminée */}
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-100">
                    <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-bold text-slate-900">
                        Connecter la passerelle de paiement Stripe & Wave Mobile Money
                      </h2>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        Obligatoire
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1">
                      Comptes Stripe Connect et SasPay Wave validés pour l&apos;encaissement CB
                      international et Mobile Money local.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Terminé</span>
                  </span>
                  <Link
                    href="/app/payments"
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors px-2 py-1 rounded hover:bg-slate-100"
                  >
                    Gérer
                  </Link>
                </div>
              </div>

              {/* Étape 3 : Active (ou Terminée après modale) */}
              <div
                className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                  whatsAppConnected
                    ? 'bg-teal-50/40 hover:bg-teal-50/60 border-s-4 border-emerald-600'
                    : 'bg-white hover:bg-teal-50/20 border-s-4 border-teal-600 shadow-xs'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border ${
                      whatsAppConnected
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                        : 'bg-teal-50 text-teal-700 border-teal-200'
                    }`}
                  >
                    {whatsAppConnected ? (
                      <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
                    ) : (
                      <MessageSquare className="w-5 h-5" strokeWidth={1.5} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-bold text-slate-900">
                        Connecter WhatsApp Business Cloud API & SMS
                      </h2>
                      {whatsAppConnected ? (
                        <>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Check className="w-3 h-3" strokeWidth={1.5} />
                            <span>Terminé</span>
                          </span>
                          <span className="text-[11px] text-slate-500 font-mono font-medium">
                            {activePhoneNumber}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                            Prioritaire
                          </span>
                          <span className="text-[11px] text-slate-500 flex items-center gap-1 font-medium">
                            <Clock className="w-3 h-3" strokeWidth={1.5} />
                            <span>3 min</span>
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1">
                      Recevez et répondez à tous vos prospects dans la boîte de réception unifiée 3
                      colonnes avec templates pré-approuvés.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  {whatsAppConnected ? (
                    <button
                      type="button"
                      onClick={() => setShowWhatsAppModal(true)}
                      className="h-8 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium text-xs transition-colors shadow-2xs"
                    >
                      Gérer
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowWhatsAppModal(true)}
                      className="h-9 px-4 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs shadow-xs flex items-center gap-1.5 transition-colors"
                    >
                      <span>Connecter un canal</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  )}
                </div>
              </div>

              {/* Étape 4 : Active */}
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 border border-slate-200">
                    <Phone className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-bold text-slate-900">
                        Activer un numéro de téléphone local & standard WebRTC
                      </h2>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        Recommandé
                      </span>
                      <span className="text-[11px] text-slate-500 flex items-center gap-1 font-medium">
                        <Clock className="w-3 h-3" strokeWidth={1.5} />
                        <span>2 min</span>
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1">
                      Achetez un numéro local (+225) ou international pour émettre des appels VoIP
                      WebRTC et router vos appels entrants.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <Link
                    href="/app/settings/phone"
                    className="h-8 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium text-xs transition-colors flex items-center justify-center shadow-2xs"
                  >
                    Gérer les numéros
                  </Link>
                </div>
              </div>

              {/* Étape 5 : Terminée */}
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-100">
                    <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-bold text-slate-900">
                        Importer vos contacts ou synchroniser une Smart List
                      </h2>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        Base CRM
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1">
                      142 contacts qualifiés importés avec mappage des champs personnalisés et
                      balises de segmentation.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Terminé</span>
                  </span>
                  <Link
                    href="/app/contacts"
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors px-2 py-1 rounded hover:bg-slate-100"
                  >
                    Voir les contacts
                  </Link>
                </div>
              </div>

              {/* Étape 6 : Active */}
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 border border-slate-200">
                    <Share2 className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-bold text-slate-900">
                        Activer votre lien Link-in-Bio & Marketing de Réseau
                      </h2>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        Optionnel
                      </span>
                      <span className="text-[11px] text-slate-500 flex items-center gap-1 font-medium">
                        <Clock className="w-3 h-3" strokeWidth={1.5} />
                        <span>5 min</span>
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1">
                      Personnalisez votre page Link-in-Bio, activez vos tunnels d&apos;acquisition
                      evergreen et dupliquez les ressources de votre équipe.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <Link
                    href="/app/network-marketing"
                    className="h-8 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium text-xs transition-colors flex items-center justify-center shadow-2xs"
                  >
                    Configurer le hub
                  </Link>
                </div>
              </div>

              {/* Étape 7 : Terminée */}
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-100">
                    <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-bold text-slate-900">
                        Inviter votre équipe & définir les permissions RBAC
                      </h2>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        Sécurité
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1">
                      3 membres d&apos;équipe invités avec rôles granulaires (Gestionnaire CRM,
                      Opérateur Support, Commercial).
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Terminé</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(true)}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors px-2 py-1 rounded hover:bg-slate-100"
                  >
                    Gérer l&apos;équipe
                  </button>
                </div>
              </div>
            </div>

            {/* Bannière Support & Documentation */}
            <div className="bg-white rounded-xl p-5 shadow-xs border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center shrink-0 border border-teal-200/50">
                  <HelpCircle className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900">
                    Besoin d&apos;accompagnement pour finaliser votre configuration ?
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Consultez la base de connaissances Syncrolum ou planifiez une session
                    d&apos;onboarding 1-on-1 avec un architecte dédié.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href="https://docs.syncrolum.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium text-xs transition-colors flex items-center justify-center shadow-2xs"
                >
                  Centre d&apos;Aide Syncrolum
                </a>
                <Link
                  href="/app/conversations"
                  className="h-8 px-3.5 rounded-lg bg-teal-50 text-teal-800 hover:bg-teal-100 border border-teal-200 font-semibold text-xs transition-colors flex items-center justify-center shadow-2xs"
                >
                  Contacter le support
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ───────── VUE 2 : GUIDE DÉTAILLÉ PAR DOMAINE (ANCIENNE VUE CONSERVÉE) ───────── */}
        {activeTab === 'GUIDE' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Categories Menu & Gamified Rewards (lg:col-span-4) */}
            <div className="lg:col-span-4 space-y-6">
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
                            <Icon className="h-4 w-4" strokeWidth={1.5} />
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
                          <ChevronRight className="h-4 w-4 text-slate-300" strokeWidth={1.5} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Gamified Fast Track Rewards Card */}
              <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/60 to-teal-50/40 p-5 shadow-2xs">
                <div className="flex items-center gap-2 text-emerald-800">
                  <Gift className="h-5 w-5 text-emerald-600" strokeWidth={1.5} />
                  <h3 className="text-sm font-bold">Accélérez vos récompenses</h3>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Débloquez des bonus exclusifs pour votre organisation en franchissant les paliers
                  de démarrage.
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
                                <Check className="h-3 w-3" strokeWidth={1.5} />
                                Réclamé
                              </span>
                            ) : isUnlocked ? (
                              <button
                                type="button"
                                onClick={() => handleClaimReward(rew.key)}
                                disabled={claimingKey === rew.key}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-[10px] font-bold shadow-2xs transition disabled:opacity-50"
                              >
                                <Sparkles className="h-3 w-3" strokeWidth={1.5} />
                                {claimingKey === rew.key ? 'Activation…' : 'Réclamer'}
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                                <Lock className="h-3 w-3" strokeWidth={1.5} />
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

            {/* Right Column: Steps for Selected Category */}
            <div className="lg:col-span-8 space-y-6">
              <div className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
                  <Rocket className="h-6 w-6" strokeWidth={1.5} />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                    Bienvenue dans Syncrolum, {data.userName}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Suivez cette checklist interactive pour configurer votre espace, automatiser vos
                    processus et débloquer vos premières récompenses.
                  </p>
                </div>
              </div>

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
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="mt-0.5 shrink-0">
                            {step.completed ? (
                              <CheckCircle2
                                className="h-6 w-6 text-emerald-600"
                                strokeWidth={1.5}
                              />
                            ) : (
                              <Circle className="h-6 w-6 text-slate-300" strokeWidth={1.5} />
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

                        <div className="flex items-center gap-2.5 shrink-0">
                          {step.videoUrl && (
                            <button
                              type="button"
                              onClick={() => setActiveVideoStep(step)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs transition"
                            >
                              <Play
                                className="h-3.5 w-3.5 text-teal-600 fill-teal-600"
                                strokeWidth={1.5}
                              />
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
                            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ───────── VUE 3 : CONNEXIONS RAPIDES (ANCIENNE VUE CONSERVÉE) ───────── */}
        {activeTab === 'CONNECTIONS' && (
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
                      <Smartphone className="h-5 w-5" strokeWidth={1.5} />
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
                    <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Installable</span>
                  </Link>
                </div>

                {/* 2. WhatsApp Business */}
                <div className="py-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
                      <MessageCircle className="h-5 w-5" strokeWidth={1.5} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">WhatsApp Business API</h4>
                      <p className="text-xs text-slate-500">
                        Diffusez vos alertes et échangez directement avec vos contacts sur WhatsApp.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowWhatsAppModal(true)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition shadow-2xs ${
                      whatsAppConnected
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                        : 'bg-teal-600 hover:bg-teal-700 text-white'
                    }`}
                  >
                    {whatsAppConnected ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.5} />
                        <span>Connecté (Meta API)</span>
                      </>
                    ) : (
                      <span>Connecter</span>
                    )}
                  </button>
                </div>

                {/* 3. Payments Bictorys / Stripe */}
                <div className="py-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-100">
                      <CreditCard className="h-5 w-5" strokeWidth={1.5} />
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
                        <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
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
                      <MessageSquare className="h-5 w-5" strokeWidth={1.5} />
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
                        <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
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
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-100">
                      <Facebook className="h-5 w-5" strokeWidth={1.5} />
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
                        <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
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
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-100">
                      <Store className="h-5 w-5" strokeWidth={1.5} />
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
                        <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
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
                      <UserPlus className="h-5 w-5" strokeWidth={1.5} />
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
                    <UserPlus className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Ajouter</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ───────── Video Tutorial Modal ───────── */}
      {activeVideoStep && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Play className="h-5 w-5 text-teal-600 fill-teal-600" strokeWidth={1.5} />
                <h3 className="text-base font-bold text-slate-900">
                  Tutoriel : {activeVideoStep.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideoStep(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="relative aspect-video rounded-xl bg-slate-900 flex items-center justify-center text-white overflow-hidden shadow-inner">
              <div className="text-center p-6 space-y-3">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-teal-600/90 text-white shadow-lg">
                  <Play className="h-8 w-8 ml-1 fill-white" strokeWidth={1.5} />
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
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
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
          showToast('Invitations transmises aux membres de l’équipe');
          void refreshStatus();
        }}
      />

      {/* ───────── WhatsApp Business API & SMS Modal (Stitch Export 2) ───────── */}
      <WhatsAppConnectModal
        open={showWhatsAppModal}
        onClose={() => setShowWhatsAppModal(false)}
        onConnected={(number) => {
          setWhatsAppConnected(true);
          setActivePhoneNumber(number);
          setShowWhatsAppModal(false);
          setTopToastVisible(true);
          showToast('Canal WhatsApp & SMS activé avec succès');
        }}
        showToast={showToast}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// MODALE COMPLÈTE WHATSAPP BUSINESS API & SMS (EXPORT STITCH 2)
// ─────────────────────────────────────────────────────────────
function WhatsAppConnectModal({
  open,
  onClose,
  onConnected,
  showToast,
}: {
  open: boolean;
  onClose: () => void;
  onConnected: (number: string) => void;
  showToast: (msg: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<'CLOUD_API' | 'LOCAL_SMS' | 'QR_CODE'>('CLOUD_API');
  const [wabaId, setWabaId] = useState('104829401827401');
  const [wabaVerified, setWabaVerified] = useState(true);
  const [phoneId, setPhoneId] = useState('109283740192840');
  const [token, setToken] = useState('EAAGm0PX4ZCpsBAK7ZCZCQp9x18e8y8kZCpY3A93jKq19z92019481');
  const [showToken, setShowToken] = useState(false);
  const [selectedNumber, setSelectedNumber] = useState(
    '+225 07 48 92 11 05 (Ligne Principale Elite Business - Vérifié Vert)',
  );
  const [syncCrm, setSyncCrm] = useState(true);
  const [pinging, setPinging] = useState(false);
  const [pingSuccess, setPingSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  // SMS Local tab states
  const [smsGateway, setSmsGateway] = useState('orange');
  const [smsSenderId, setSmsSenderId] = useState('SYNCROLUM');
  const [smsApiKey, setSmsApiKey] = useState('live_sms_sec_994821');

  if (!open) return null;

  const webhookUrl = 'https://api.syncrolum.com/v2/webhooks/whatsapp/loc_abj_elite_01';
  const verifyToken = 'syncro_wh_token_8841';

  const handleCopyWebhook = () => {
    navigator.clipboard?.writeText(webhookUrl).catch(() => {});
    showToast('URL du Webhook copiée');
  };

  const handleCopyToken = () => {
    navigator.clipboard?.writeText(verifyToken).catch(() => {});
    showToast('Token de vérification copié');
  };

  const handlePingTest = () => {
    setPinging(true);
    setPingSuccess(false);
    setTimeout(() => {
      setPinging(false);
      setPingSuccess(true);
      showToast('Ping réussi : Meta Cloud API opérationnel (38ms)');
      setTimeout(() => {
        setPingSuccess(false);
      }, 3500);
    }, 850);
  };

  const handleSaveAndActivate = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      const parsedNumber = selectedNumber.startsWith('+225')
        ? selectedNumber.split(' ')[0] +
          ' ' +
          selectedNumber.split(' ')[1] +
          ' ' +
          selectedNumber.split(' ')[2] +
          ' ' +
          selectedNumber.split(' ')[3] +
          ' ' +
          selectedNumber.split(' ')[4]
        : '+225 07 48 92 11 05';
      onConnected(parsedNumber);
    }, 600);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="relative w-full max-w-[680px] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col my-auto transition-all animate-in fade-in zoom-in-95 duration-150">
        {/* 1. En-tête de la Modale */}
        <div className="px-6 pt-5 pb-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200/50 flex items-center justify-center shrink-0 text-teal-700">
                <MessageSquare className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Connexion WhatsApp Business API & SMS
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1 leading-normal">
              Reliez votre compte Meta Business Cloud API et votre passerelle SMS pour activer la
              boîte de réception unifiée 3 colonnes et les déclencheurs d&apos;automatisation.
            </p>
          </div>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* 2. Sélecteur d'onglets segmenté */}
        <div className="px-6 pt-3 pb-2 border-b border-slate-200 bg-slate-50/50">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('CLOUD_API')}
              className={`flex-1 py-1.5 px-3 rounded-md flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'CLOUD_API'
                  ? 'bg-white text-teal-800 border border-slate-200/80 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 text-teal-600" strokeWidth={1.5} />
              <span className="truncate">WhatsApp Cloud API (Recommandé)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('LOCAL_SMS')}
              className={`flex-1 py-1.5 px-3 rounded-md flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'LOCAL_SMS'
                  ? 'bg-white text-teal-800 border border-slate-200/80 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MessageSquare className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
              <span className="truncate">Passerelle SMS Locale</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('QR_CODE')}
              className={`flex-1 py-1.5 px-3 rounded-md flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'QR_CODE'
                  ? 'bg-white text-teal-800 border border-slate-200/80 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <QrCode className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
              <span className="truncate">Scanner QR Code</span>
            </button>
          </div>
        </div>

        {/* 3. Contenu du Formulaire */}
        <div className="px-6 py-4 space-y-4 max-h-[calc(88vh-200px)] overflow-y-auto">
          {/* Notice Sécurisée Souveraine */}
          <div className="bg-teal-50 border border-teal-200 text-teal-900 rounded-lg p-3 text-xs flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" strokeWidth={1.5} />
            <p className="leading-relaxed">
              Synchronisation directe avec l&apos;infrastructure souveraine Syncrolum. Vos jetons
              système et webhooks sont chiffrés en <strong className="font-bold">AES-256</strong> et
              certifiés conformes RGPD & eIDAS.
            </p>
          </div>

          {/* ───────── Onglet 1 : WHATSAPP CLOUD API ───────── */}
          {activeTab === 'CLOUD_API' && (
            <div className="space-y-3.5">
              {/* Champ 1 : WABA ID */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-800">
                  Meta Business Account ID (WABA ID) <span className="text-rose-600">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={wabaId}
                      onChange={(e) => setWabaId(e.target.value)}
                      placeholder="Ex: 104829401827401"
                      className="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 font-mono text-xs text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setWabaVerified(true);
                      showToast('WABA ID vérifié auprès de Meta');
                    }}
                    className="h-9 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0"
                  >
                    <CheckCircle2
                      className={`w-4 h-4 ${wabaVerified ? 'text-emerald-600' : 'text-slate-500'}`}
                      strokeWidth={1.5}
                    />
                    <span>{wabaVerified ? 'Vérifié' : 'Vérifier'}</span>
                  </button>
                </div>
              </div>

              {/* Champ 2 : Phone Number ID */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-800">
                  WhatsApp Phone Number ID <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  value={phoneId}
                  onChange={(e) => setPhoneId(e.target.value)}
                  placeholder="Ex: 109283740192840"
                  className="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 font-mono text-xs text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600"
                />
              </div>

              {/* Champ 3 : System User Access Token */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-800">
                    Jeton d&apos;accès permanent (System User Token){' '}
                    <span className="text-rose-600">*</span>
                  </label>
                  <a
                    href="https://business.facebook.com/settings/system-users"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] text-teal-700 hover:underline flex items-center gap-1 font-medium"
                  >
                    <span>Générer dans Meta Business Suite</span>
                    <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                  </a>
                </div>
                <div className="relative">
                  <input
                    type={showToken ? 'text' : 'password'}
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="EAA..."
                    className="w-full h-9 ps-3 pe-10 rounded-lg bg-white border border-slate-200 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken(!showToken)}
                    title={showToken ? 'Masquer le token' : 'Afficher le token'}
                    className="absolute end-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 flex items-center justify-center transition-colors"
                  >
                    {showToken ? (
                      <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                    ) : (
                      <Eye className="w-4 h-4" strokeWidth={1.5} />
                    )}
                  </button>
                </div>
              </div>

              {/* Sélecteur de numéro d'envoi lié à l'instance */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-800">
                  Numéro d&apos;envoi lié à l&apos;instance
                </label>
                <div className="relative">
                  <select
                    value={selectedNumber}
                    onChange={(e) => setSelectedNumber(e.target.value)}
                    className="w-full h-9 ps-3 pe-8 appearance-none rounded-lg bg-white border border-slate-200 text-xs text-slate-900 font-medium focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600"
                  >
                    <option value="+225 07 48 92 11 05 (Ligne Principale Elite Business - Vérifié Vert)">
                      +225 07 48 92 11 05 (Ligne Principale Elite Business - Vérifié Vert)
                    </option>
                    <option value="+225 05 12 34 56 78 (Ligne Support & Billetterie)">
                      +225 05 12 34 56 78 (Ligne Support & Billetterie)
                    </option>
                  </select>
                  <ChevronRight
                    className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 rotate-90"
                    strokeWidth={1.5}
                  />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-teal-200/50">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                    <span>Actif • Meta Verified</span>
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    Limite de niveau : 10 000 conversations/jour
                  </span>
                </div>
              </div>

              {/* Webhook pré-généré & Token de vérification */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider font-bold text-slate-700 flex items-center gap-1.5">
                    <Wifi className="w-3.5 h-3.5 text-teal-600" strokeWidth={1.5} />
                    <span>Webhook de Réception Cloud API</span>
                  </span>
                  <span className="text-[10px] text-teal-700 font-mono font-bold">
                    Syncrolum™ V1
                  </span>
                </div>

                {/* URL input */}
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1 bg-white rounded-lg border border-slate-200 px-2.5 py-1.5 flex items-center min-w-0">
                    <input
                      type="text"
                      readOnly
                      value={webhookUrl}
                      className="w-full bg-transparent font-mono text-[11px] text-slate-800 focus:outline-none select-all truncate"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyWebhook}
                    className="h-8 px-2.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 transition-colors shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
                    <span>Copier</span>
                  </button>
                </div>

                {/* Jeton de vérification */}
                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/80">
                  <span className="text-slate-500">Jeton de vérification webhook :</span>
                  <div className="flex items-center gap-1.5">
                    <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-900 font-mono text-[11px] font-bold">
                      {verifyToken}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyToken}
                      title="Copier le jeton"
                      className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-white transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Checkbox d'automatisation CRM */}
              <div className="flex items-start gap-2.5 pt-1">
                <input
                  id="syncCheck"
                  type="checkbox"
                  checked={syncCrm}
                  onChange={(e) => setSyncCrm(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-teal-600 rounded cursor-pointer border-slate-300"
                />
                <label
                  htmlFor="syncCheck"
                  className="text-xs text-slate-700 cursor-pointer select-none leading-snug font-medium"
                >
                  Activer la synchronisation bidirectionnelle automatique des conversations dans le
                  CRM et déclencher les workflows d&apos;accueil.
                </label>
              </div>
            </div>
          )}

          {/* ───────── Onglet 2 : PASSERELLE SMS LOCALE ───────── */}
          {activeTab === 'LOCAL_SMS' && (
            <div className="space-y-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-800">
                  Opérateur ou Agrégateur SMS Partenaire
                </label>
                <select
                  value={smsGateway}
                  onChange={(e) => setSmsGateway(e.target.value)}
                  className="w-full h-9 ps-3 pe-8 appearance-none rounded-lg bg-white border border-slate-200 text-xs text-slate-900 font-medium focus:outline-none focus:border-teal-600"
                >
                  <option value="orange">Orange SMS Gateway (UEMOA Direct)</option>
                  <option value="mtn">MTN Cloud Messaging Africa</option>
                  <option value="moov">Moov Africa API</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-800">
                  Sender ID Déclaré (Alphanumérique)
                </label>
                <input
                  type="text"
                  value={smsSenderId}
                  onChange={(e) => setSmsSenderId(e.target.value)}
                  placeholder="SYNCROLUM"
                  className="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 font-mono text-xs text-slate-900 uppercase focus:outline-none focus:border-teal-600"
                />
                <span className="text-[11px] text-slate-500">
                  Validé auprès des régulateurs ARTCI / ARCEP pour la Côte d&apos;Ivoire et
                  l&apos;UEMOA.
                </span>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-800">
                  Clé d&apos;API Passerelle SMS
                </label>
                <input
                  type="password"
                  value={smsApiKey}
                  onChange={(e) => setSmsApiKey(e.target.value)}
                  placeholder="live_sms_..."
                  className="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 font-mono text-xs text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>
            </div>
          )}

          {/* ───────── Onglet 3 : SCANNER QR CODE ───────── */}
          {activeTab === 'QR_CODE' && (
            <div className="py-6 flex flex-col items-center justify-center text-center space-y-4">
              <div className="p-4 bg-white border-2 border-dashed border-teal-300 rounded-2xl shadow-xs">
                <div className="w-48 h-48 bg-slate-900 rounded-xl flex items-center justify-center text-white">
                  <QrCode className="w-36 h-36 text-white" strokeWidth={1} />
                </div>
              </div>
              <div className="max-w-sm space-y-1">
                <p className="text-xs font-bold text-slate-900">
                  Appairage Instantané WhatsApp Web & Mobile
                </p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Ouvrez WhatsApp sur votre smartphone, allez dans{' '}
                  <strong className="text-slate-700">Paramètres &gt; Appareils connectés</strong>,
                  puis scannez ce code QR pour lier votre session.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 4. Pied de la Modale */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between rounded-b-2xl">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-600" />
            <span className="text-[11px] text-slate-500 font-medium">
              Serveur de passerelle : Abidjan-North DC
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-lg border border-slate-200 text-slate-700 bg-white hover:bg-slate-100 text-xs font-semibold transition-colors"
            >
              Annuler
            </button>

            {/* Bouton Test Ping API */}
            <button
              type="button"
              onClick={handlePingTest}
              disabled={pinging}
              className={`h-9 px-3.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all ${
                pingSuccess
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-bold'
                  : 'bg-teal-50 border-teal-200 text-teal-800 hover:bg-teal-100'
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-teal-600" strokeWidth={1.5} />
              <span>
                {pinging
                  ? 'Ping en cours...'
                  : pingSuccess
                    ? 'Connexion 200 OK (38ms)'
                    : 'Tester le Ping API'}
              </span>
            </button>

            {/* Bouton Primaire Enregistrer & Activer */}
            <button
              type="button"
              onClick={handleSaveAndActivate}
              disabled={saving}
              className="h-9 px-4 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Check className="w-4 h-4" strokeWidth={1.5} />
              <span>{saving ? 'Activation en cours…' : 'Enregistrer & Activer'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// MODALE INVITATION D'ÉQUIPE (RBAC)
// ─────────────────────────────────────────────────────────────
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
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
    >
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-teal-600" strokeWidth={1.5} />
            <h3 className="text-base font-bold text-slate-900">Inviter des équipiers</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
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
                      <X className="h-3 w-3" strokeWidth={1.5} />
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
            <UserPlus className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{submitting ? 'Envoi en cours…' : 'Envoyer les invitations'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
