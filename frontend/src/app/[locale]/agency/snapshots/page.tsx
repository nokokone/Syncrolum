/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState, useEffect, Suspense, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Layers,
  Plus,
  ArrowUpRight,
  Share2,
  Download,
  Trash2,
  CheckCircle2,
  Search,
  X,
  Loader2,
  Building2,
  Sliders,
  Check,
  AlertCircle,
  Sparkles,
  LayoutGrid,
  List,
  Terminal,
  ArrowRight,
  ExternalLink,
  Copy,
  Clock,
  Shield,
  RefreshCw,
  GitBranch,
  Settings,
  Eye,
  Lock,
  Unlock,
} from 'lucide-react';

interface SnapshotPack {
  id: string;
  code: string;
  name: string;
  industry: string;
  version: string;
  category: 'BUSINESS' | 'SYSTEM' | 'ARCHIVE';
  description: string;
  stats: {
    workflowsCount: number;
    funnelsCount: number;
    formsCount: number;
    pipelinesCount: number;
    templatesCount: number;
  };
  deploymentsCount: number;
  lastDeployedDate: string;
  isPopular?: boolean;
}

const DEFAULT_SNAPSHOT_PACKS: SnapshotPack[] = [
  {
    id: 'snap_b2b',
    code: 'SNAP-B2B-01',
    name: 'Pack SaaS B2B & Prestations',
    industry: 'Services & Agences',
    version: '4.2',
    category: 'BUSINESS',
    description:
      '14 workflows nodaux, 3 tunnels d’acquisition haute conversion, qualification leads, calendrier démo et réconciliation Stripe Connect.',
    stats: {
      workflowsCount: 14,
      funnelsCount: 3,
      formsCount: 4,
      pipelinesCount: 2,
      templatesCount: 12,
    },
    deploymentsCount: 18,
    lastDeployedDate: 'Il y a 2h',
    isPopular: true,
  },
  {
    id: 'snap_btp',
    code: 'SNAP-BTP-02',
    name: 'Pack BTP, Bâtiment & Chantiers',
    industry: 'Construction & Travaux',
    version: '3.8',
    category: 'BUSINESS',
    description:
      'Suivi des devis chantiers, relances automatiques WhatsApp, coordination sous-traitants et réclamations formulaires terrain.',
    stats: {
      workflowsCount: 10,
      funnelsCount: 2,
      formsCount: 5,
      pipelinesCount: 3,
      templatesCount: 8,
    },
    deploymentsCount: 9,
    lastDeployedDate: 'Hier',
  },
  {
    id: 'snap_health',
    code: 'SNAP-SANTE-03',
    name: 'Pack Clinique, Santé & Praticiens',
    industry: 'Santé & Médical',
    version: '4.2',
    category: 'BUSINESS',
    description:
      'Dossier Médical Partagé (DMP) 360, agenda médical avec rappels SMS anti-no-show, triage IA et fiches consultations dématérialisées.',
    stats: {
      workflowsCount: 16,
      funnelsCount: 4,
      formsCount: 6,
      pipelinesCount: 2,
      templatesCount: 14,
    },
    deploymentsCount: 12,
    lastDeployedDate: 'Il y a 30m',
    isPopular: true,
  },
  {
    id: 'snap_mlm',
    code: 'SNAP-MLM-04',
    name: 'Marketing de Réseau & Duplication',
    industry: 'Distribution & MLM',
    version: '3.5',
    category: 'BUSINESS',
    description:
      'Arbre unilevel, réplication automatique de liens bio /bio/[slug], webinaires evergreen et assistant de closing Feel, Felt, Found.',
    stats: {
      workflowsCount: 12,
      funnelsCount: 3,
      formsCount: 3,
      pipelinesCount: 2,
      templatesCount: 10,
    },
    deploymentsCount: 8,
    lastDeployedDate: 'Il y a 3j',
  },
  {
    id: 'snap_conseil',
    code: 'SNAP-CONSEIL-05',
    name: 'Cabinet Conseil & Juridique',
    industry: 'Conseil & Audit',
    version: '2.9',
    category: 'BUSINESS',
    description:
      'Diagnostic préalable en ligne, signature électronique, qualification automatique et facturation récurrente d’honoraires.',
    stats: {
      workflowsCount: 8,
      funnelsCount: 2,
      formsCount: 4,
      pipelinesCount: 2,
      templatesCount: 6,
    },
    deploymentsCount: 6,
    lastDeployedDate: 'Il y a 5j',
  },
  {
    id: 'snap_immo',
    code: 'SNAP-IMMO-06',
    name: 'Immobilier Prestige & Promotion',
    industry: 'Immobilier & Foncier',
    version: '3.1',
    category: 'BUSINESS',
    description:
      'Diffusion de mandats, visites 3D programmées par WhatsApp, rapprochement automatique acquéreurs/biens et signatures en ligne.',
    stats: {
      workflowsCount: 11,
      funnelsCount: 3,
      formsCount: 4,
      pipelinesCount: 3,
      templatesCount: 9,
    },
    deploymentsCount: 7,
    lastDeployedDate: 'Il y a 1 sem.',
  },
  {
    id: 'snap_ecommerce',
    code: 'SNAP-ECOM-07',
    name: 'E-Commerce & Retail Wave/Orange',
    industry: 'Commerce & Vente',
    version: '2.4',
    category: 'BUSINESS',
    description:
      'Paiements directs Wave, Orange Money et MTN, récupération de paniers abandonnés par SMS et confirmation de livraison.',
    stats: {
      workflowsCount: 9,
      funnelsCount: 2,
      formsCount: 2,
      pipelinesCount: 2,
      templatesCount: 8,
    },
    deploymentsCount: 5,
    lastDeployedDate: 'Il y a 2 sem.',
  },
  {
    id: 'snap_blank',
    code: 'SNAP-SYS-00',
    name: 'Espace Vierge Standard Système',
    industry: 'Système & Fondations',
    version: '1.0',
    category: 'SYSTEM',
    description:
      'Socle vierge multi-tenant standard sans workflows pré-chargés pour les projets sur-mesure.',
    stats: {
      workflowsCount: 0,
      funnelsCount: 0,
      formsCount: 1,
      pipelinesCount: 1,
      templatesCount: 2,
    },
    deploymentsCount: 4,
    lastDeployedDate: 'Il y a 1 mois',
  },
];

const RECENT_DEPLOYMENT_LOGS = [
  {
    id: 'dep_1',
    snapshotName: 'Pack Clinique, Santé & Praticiens',
    targetOrgName: 'Clinique Médicale Abidjan Nord',
    targetLocationId: 'loc_abj_4981',
    componentsCount: 284,
    durationSeconds: '42.4s',
    status: 'SUCCESS',
    timestamp: '26 Nov 2026, 21:14',
    operator: 'Koné Noko (Admin)',
  },
  {
    id: 'dep_2',
    snapshotName: 'Pack SaaS B2B & Prestations',
    targetOrgName: 'OmniDistribution Dakar',
    targetLocationId: 'loc_dkr_8831',
    componentsCount: 246,
    durationSeconds: '39.8s',
    status: 'SUCCESS',
    timestamp: '26 Nov 2026, 18:30',
    operator: 'Koné Noko (Admin)',
  },
  {
    id: 'dep_3',
    snapshotName: 'Pack BTP, Bâtiment & Chantiers',
    targetOrgName: 'BTP Ivoire Génie Civil',
    targetLocationId: 'loc_ci_5521',
    componentsCount: 198,
    durationSeconds: '45.1s',
    status: 'SUCCESS',
    timestamp: '25 Nov 2026, 14:22',
    operator: 'Koné Noko (Admin)',
  },
  {
    id: 'dep_4',
    snapshotName: 'Pack Clinique, Santé & Praticiens',
    targetOrgName: 'Cabinet Dentaire Plateau Santé',
    targetLocationId: 'loc_abj_6319',
    componentsCount: 284,
    durationSeconds: '41.2s',
    status: 'SUCCESS',
    timestamp: '24 Nov 2026, 09:15',
    operator: 'Koné Noko (Admin)',
  },
];

const GLOBAL_VARIABLES = [
  {
    key: '{{agency.name}}',
    value: 'Syncrolum Sovereign Agency',
    category: 'Identité',
    locked: true,
  },
  {
    key: '{{agency.support_email}}',
    value: 'support@syncrolum.com',
    category: 'Support',
    locked: true,
  },
  {
    key: '{{agency.support_phone}}',
    value: '+225 07 48 92 11 05',
    category: 'Télécom',
    locked: false,
  },
  {
    key: '{{agency.portal_url}}',
    value: 'https://app.syncrolum.com',
    category: 'Portail',
    locked: true,
  },
  {
    key: '{{agency.terms_url}}',
    value: 'https://syncrolum.com/fr/terms',
    category: 'Légal',
    locked: true,
  },
  { key: '{{agency.default_currency}}', value: 'XOF', category: 'Finance', locked: false },
];

function SnapshotsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState<'ALL' | 'BUSINESS' | 'SYSTEM' | 'VARIABLES' | 'LOGS'>(
    'ALL',
  );
  const [viewMode, setViewMode] = useState<'GRID' | 'TABLE'>('GRID');
  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState('ALL');

  // Modals state
  const [deployWizardOpen, setDeployWizardOpen] = useState(false);
  const [selectedPackToDeploy, setSelectedPackToDeploy] = useState<SnapshotPack | null>(null);
  const [targetSubAccount, setTargetSubAccount] = useState('sub_1');
  const [conflictStrategy, setConflictStrategy] = useState<'MERGE' | 'OVERWRITE'>('MERGE');

  // Deployment progress modal
  const [isDeployingProgress, setIsDeployingProgress] = useState(false);
  const [deployProgressPct, setDeployProgressPct] = useState(0);
  const [isDeploySuccessModal, setIsDeploySuccessModal] = useState(false);

  // Create Snapshot wizard
  const [isCreateSnapshotOpen, setIsCreateSnapshotOpen] = useState(false);
  const [createStep, setCreateStep] = useState<1 | 2 | 3>(1);

  // Global variables state
  const [variables, setVariables] = useState(GLOBAL_VARIABLES);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const filteredPacks = useMemo(() => {
    return DEFAULT_SNAPSHOT_PACKS.filter((p) => {
      if (activeTab === 'BUSINESS' && p.category !== 'BUSINESS') return false;
      if (activeTab === 'SYSTEM' && p.category !== 'SYSTEM') return false;
      if (industryFilter !== 'ALL' && p.industry !== industryFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!p.name.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q))
          return false;
      }
      return true;
    });
  }, [activeTab, industryFilter, search]);

  const handleStartDeploy = () => {
    setDeployWizardOpen(false);
    setIsDeployingProgress(true);
    setDeployProgressPct(10);

    const interval = setInterval(() => {
      setDeployProgressPct((prev) => {
        if (prev >= 95) {
          clearInterval(interval);
          setTimeout(() => {
            setIsDeployingProgress(false);
            setIsDeploySuccessModal(true);
          }, 600);
          return 100;
        }
        return prev + 15;
      });
    }, 400);
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-6 right-6 z-50 bg-teal-900 border border-teal-500 text-teal-100 px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Snapshots d’Agence &amp; Déploiement 1-Clic
            </h1>
            <span className="rounded-full bg-teal-50 border border-teal-200/80 px-2.5 py-0.5 text-[10px] font-bold text-teal-800 uppercase tracking-wider">
              Blueprints Métier
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Déployez des architectures complètes (tunnels, workflows, CRM, formulaires) sur
            n’importe quel sous-compte en 42 secondes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('VARIABLES')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <Sliders className="h-3.5 w-3.5 text-teal-600" />
            <span>Variables Globales</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsCreateSnapshotOpen(true);
              setCreateStep(1);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition"
          >
            <Plus className="h-4 w-4" />
            <span>Créer un Snapshot</span>
          </button>
        </div>
      </div>

      {/* 4 KPIs Snapshots */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Total Snapshots Créés
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Layers className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">12</span>
            <span className="text-xs font-semibold text-teal-700">6 Modèles Officiels</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Prêts pour déploiement 1-clic</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Déploiements Réussis
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">42</span>
            <span className="text-xs font-semibold text-emerald-600">100% Succès</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Zéro conflit de schéma multi-tenant</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Dernière Propagation
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-base font-bold text-slate-900 truncate">Clinique Médicale</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">284 composants injectés en 42.4s</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Mappage des Variables
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">100%</span>
            <span className="text-xs font-semibold text-emerald-600">Automatique</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Variables globales propagées en temps réel
          </p>
        </div>
      </div>

      {/* Onglets & Contrôles */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Onglets */}
          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('ALL')}
              className={`px-3 py-1.5 rounded-md transition ${
                activeTab === 'ALL'
                  ? 'bg-white text-teal-800 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tous les Snapshots ({DEFAULT_SNAPSHOT_PACKS.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('BUSINESS')}
              className={`px-3 py-1.5 rounded-md transition ${
                activeTab === 'BUSINESS'
                  ? 'bg-white text-teal-800 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Modèles Métier
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('SYSTEM')}
              className={`px-3 py-1.5 rounded-md transition ${
                activeTab === 'SYSTEM'
                  ? 'bg-white text-teal-800 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Modèles Système
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('LOGS')}
              className={`px-3 py-1.5 rounded-md transition ${
                activeTab === 'LOGS'
                  ? 'bg-white text-teal-800 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Journal des Déploiements ({RECENT_DEPLOYMENT_LOGS.length})
            </button>
          </div>

          {/* Recherche & Switcher */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute start-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un modèle..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 ps-8 pe-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none"
              />
            </div>

            {/* Switcher Grille / Tableau */}
            <div className="flex items-center border border-slate-200 rounded-lg p-0.5 bg-slate-50">
              <button
                type="button"
                onClick={() => setViewMode('GRID')}
                className={`p-1 rounded-md transition ${
                  viewMode === 'GRID'
                    ? 'bg-white text-teal-700 shadow-xs'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('TABLE')}
                className={`p-1 rounded-md transition ${
                  viewMode === 'TABLE'
                    ? 'bg-white text-teal-700 shadow-xs'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* VUE 1 : GRILLE BENTO DES SNAPSHOTS */}
      {(activeTab === 'ALL' || activeTab === 'BUSINESS' || activeTab === 'SYSTEM') &&
        viewMode === 'GRID' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredPacks.map((pack) => (
              <div
                key={pack.id}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md hover:border-teal-300"
              >
                <div>
                  {/* Header Card */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 font-bold border border-teal-200/60">
                        <Layers className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition">
                          {pack.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                          <span className="font-semibold text-teal-800 bg-teal-50 px-1.5 py-0.2 rounded">
                            {pack.industry}
                          </span>
                          <span>•</span>
                          <span className="font-mono text-slate-400 font-medium">
                            v{pack.version}
                          </span>
                        </div>
                      </div>
                    </div>

                    {pack.isPopular && (
                      <span className="rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-2 py-0.5">
                        Populaire
                      </span>
                    )}
                  </div>

                  {/* Description */}
                  <p className="text-xs text-slate-600 mt-3.5 leading-relaxed line-clamp-3">
                    {pack.description}
                  </p>

                  {/* Composants Inclus (Badges) */}
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs border border-slate-100 font-mono">
                    <div>
                      <div className="text-[10px] text-slate-400">Workflows</div>
                      <div className="font-bold text-slate-800">{pack.stats.workflowsCount}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Tunnels</div>
                      <div className="font-bold text-slate-800">{pack.stats.funnelsCount}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Formulaires</div>
                      <div className="font-bold text-slate-800">{pack.stats.formsCount}</div>
                    </div>
                  </div>
                </div>

                {/* Bottom Actions Card */}
                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">
                    {pack.deploymentsCount} déploiements
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPackToDeploy(pack);
                        setDeployWizardOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition"
                    >
                      <span>Déployer 1-Clic</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {/* Carte Spéciale : Créer un Snapshot Personnalisé */}
            <div
              onClick={() => {
                setIsCreateSnapshotOpen(true);
                setCreateStep(1);
              }}
              className="cursor-pointer rounded-2xl border-2 border-dashed border-teal-300 bg-teal-50/20 p-6 flex flex-col items-center justify-center text-center hover:bg-teal-50/50 hover:border-teal-500 transition space-y-3"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-100 text-teal-700">
                <Plus className="h-6 w-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Créer un Nouveau Snapshot Personnalisé
                </h4>
                <p className="text-xs text-slate-500 max-w-xs mt-1">
                  Clonez l’environnement d’un sous-compte existant ou compilez vos propres actifs
                  agence.
                </p>
              </div>
              <span className="text-xs font-bold text-teal-700 hover:underline">
                Ouvrir le Wizard de Compilation →
              </span>
            </div>
          </div>
        )}

      {/* VUE 2 : TABLEAU DES SNAPSHOTS */}
      {(activeTab === 'ALL' || activeTab === 'BUSINESS' || activeTab === 'SYSTEM') &&
        viewMode === 'TABLE' && (
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">Nom du Snapshot</th>
                  <th className="py-3 px-3">Secteur d’Activité</th>
                  <th className="py-3 px-3">Composants</th>
                  <th className="py-3 px-3">Version</th>
                  <th className="py-3 px-3">Déploiements</th>
                  <th className="py-3 px-4 text-end">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPacks.map((pack) => (
                  <tr key={pack.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 font-bold text-slate-900">{pack.name}</td>
                    <td className="py-3 px-3">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-semibold">
                        {pack.industry}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600">
                      {pack.stats.workflowsCount} workflows, {pack.stats.funnelsCount} tunnels
                    </td>
                    <td className="py-3 px-3 font-mono text-teal-700 font-bold">v{pack.version}</td>
                    <td className="py-3 px-3 font-mono text-slate-700">{pack.deploymentsCount}</td>
                    <td className="py-3 px-4 text-end">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPackToDeploy(pack);
                          setDeployWizardOpen(true);
                        }}
                        className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold px-3 py-1 text-xs transition"
                      >
                        Déployer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      {/* VUE 3 : JOURNAL DES DÉPLOIEMENTS */}
      {activeTab === 'LOGS' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs space-y-4 p-5 animate-in fade-in">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Journal d’Audit &amp; Propagations Flotte
              </h3>
              <p className="text-xs text-slate-500">
                Historique scellé de tous les déploiements de snapshots sur les sous-comptes
                clients.
              </p>
            </div>
            <button
              type="button"
              onClick={() => showToast('Journal d’audit actualisé.')}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-3">Date &amp; Heure</th>
                  <th className="py-3 px-4">Snapshot Déployé</th>
                  <th className="py-3 px-4">Sous-Compte Cible</th>
                  <th className="py-3 px-3">Composants</th>
                  <th className="py-3 px-3">Durée</th>
                  <th className="py-3 px-3">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {RECENT_DEPLOYMENT_LOGS.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-500">
                      {log.timestamp}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">{log.snapshotName}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{log.targetOrgName}</div>
                      <div className="font-mono text-[10px] text-teal-700">
                        {log.targetLocationId}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono">{log.componentsCount} injectés</td>
                    <td className="py-3 px-3 font-mono text-emerald-700 font-bold">
                      {log.durationSeconds}
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
                        <CheckCircle2 className="h-3 w-3" />
                        Scellé
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VUE 4 : VARIABLES GLOBALES DE L'AGENCE */}
      {activeTab === 'VARIABLES' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Variables Globales de l’Agence</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Ces variables dynamiques sont injectées automatiquement dans tous les tunnels,
                formulaires et modèles WhatsApp lors du déploiement.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                showToast('Variables globales propagées avec succès aux 48 sous-comptes.')
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Propager aux 48 Sous-Comptes</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">Balise de Variable</th>
                  <th className="py-3 px-4">Valeur Configurée</th>
                  <th className="py-3 px-3">Catégorie</th>
                  <th className="py-3 px-3">Verrouillage</th>
                  <th className="py-3 px-4 text-end">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {variables.map((v) => (
                  <tr key={v.key} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 font-mono font-bold text-teal-800">{v.key}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{v.value}</td>
                    <td className="py-3 px-3">
                      <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-bold">
                        {v.category}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      {v.locked ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
                          <Lock className="h-3 w-3" />
                          Verrouillé Agence
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-700">
                          <Unlock className="h-3 w-3" />
                          Modifiable Client
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-end">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(v.key);
                          showToast(`Balise ${v.key} copiée.`);
                        }}
                        className="text-slate-400 hover:text-slate-800"
                        title="Copier la balise"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODALE 1 : ASSISTANT DE DÉPLOIEMENT SNAPSHOT (AVANT DÉPART) */}
      {deployWizardOpen && selectedPackToDeploy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Déployer {selectedPackToDeploy.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDeployWizardOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Sous-Compte Client Cible *
                </label>
                <select
                  value={targetSubAccount}
                  onChange={(e) => setTargetSubAccount(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-teal-500 focus:outline-none"
                >
                  <option value="sub_1">Clinique Médicale Abidjan Nord (loc_abj_4981)</option>
                  <option value="sub_2">Nexus Immobilier &amp; Promotion (loc_abj_1042)</option>
                  <option value="sub_3">OmniDistribution Dakar (loc_dkr_8831)</option>
                  <option value="sub_5">Cabinet Dentaire Plateau Santé (loc_abj_6319)</option>
                  <option value="sub_6">Garage Mécanique Express Pro (loc_abj_2290)</option>
                </select>
              </div>

              {/* Stratégie de Conflits */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Gestion des Conflits d’Éléments Existants
                </label>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div
                    onClick={() => setConflictStrategy('MERGE')}
                    className={`cursor-pointer rounded-xl border p-3 text-xs transition ${
                      conflictStrategy === 'MERGE'
                        ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-600'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="font-bold text-slate-900">Fusionner sans écraser</div>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Conserve les personnalisations existantes du client.
                    </p>
                  </div>
                  <div
                    onClick={() => setConflictStrategy('OVERWRITE')}
                    className={`cursor-pointer rounded-xl border p-3 text-xs transition ${
                      conflictStrategy === 'OVERWRITE'
                        ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-600'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="font-bold text-slate-900">Écraser &amp; Réinitialiser</div>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Remplace l’ensemble par les modèles du Snapshot.
                    </p>
                  </div>
                </div>
              </div>

              {/* Récapitulatif des Actifs Déployés */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5">
                <span className="font-bold text-slate-900">Composants prêts pour injection :</span>
                <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-600">
                  <div>✓ {selectedPackToDeploy.stats.workflowsCount} Workflows Nodaux</div>
                  <div>✓ {selectedPackToDeploy.stats.funnelsCount} Tunnels d’Acquisition</div>
                  <div>✓ {selectedPackToDeploy.stats.formsCount} Formulaires Dynamiques</div>
                  <div>✓ {selectedPackToDeploy.stats.pipelinesCount} Pipelines de Closing</div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeployWizardOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleStartDeploy}
                  className="px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-xs font-bold text-white shadow-sm transition"
                >
                  Lancer le Déploiement Immédiat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODALE 2 : DÉPLOIEMENT EN COURS (SIMULATION TTY LIVE LOGS) */}
      {isDeployingProgress && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-6 text-white space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-teal-400" />
                <h3 className="text-sm font-bold text-white">
                  Déploiement en cours : {selectedPackToDeploy?.name || 'Snapshot'}
                </h3>
              </div>
              <span className="font-mono text-xs font-bold text-teal-400">
                {deployProgressPct}%
              </span>
            </div>

            {/* Barre de Progression */}
            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${deployProgressPct}%` }}
              />
            </div>

            {/* TTY Console Output */}
            <div className="rounded-xl bg-black p-3.5 font-mono text-[11px] text-emerald-400 space-y-1.5 border border-slate-800">
              <div className="text-slate-500">
                [TTY #4] Session active sur cluster Paris/Abidjan...
              </div>
              <div>[TTY #4] Vérification de l&apos;espace multi-tenant... OK</div>
              {deployProgressPct >= 30 && (
                <div>[TTY #4] Injection des 14 workflows de closing nodaux... OK</div>
              )}
              {deployProgressPct >= 60 && (
                <div>[TTY #4] Compilation des 3 tunnels et formulaires de capture... OK</div>
              )}
              {deployProgressPct >= 80 && (
                <div>[TTY #4] Mappage des variables d&apos;agence et passerelle VoIP... OK</div>
              )}
              {deployProgressPct >= 95 && (
                <div className="text-teal-300 font-bold">
                  [TTY #4] Finalisation atomique &amp; scellement réussi !
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODALE 3 : DÉPLOIEMENT TERMINÉ À 100% */}
      {isDeploySuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 p-6 space-y-5 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-sm">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-slate-900">
                Snapshot Déployé à 100 % avec Succès
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                L’ensemble des 6 modules, pipelines CRM et variables ont été provisionnés sur le
                sous-compte en 42.4s.
              </p>
            </div>

            {/* 6 Modules Checklist */}
            <div className="grid grid-cols-2 gap-2 text-start text-xs rounded-xl bg-slate-50 p-3.5 border border-slate-100">
              <div className="flex items-center gap-1.5 text-slate-800 font-medium">
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Workflows Nodaux (14/14)</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-800 font-medium">
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Tunnels de Capture (3/3)</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-800 font-medium">
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Formulaires &amp; Enquêtes (4/4)</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-800 font-medium">
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Pipelines &amp; Tags CRM (2/2)</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-800 font-medium">
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Modèles WhatsApp &amp; SMS (8/8)</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-800 font-medium">
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Passerelle Télécom Scellée</span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setIsDeploySuccessModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Fermer
              </button>
              <Link
                href="/fr/app/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 px-5 py-2 text-xs font-bold text-white shadow-sm transition"
              >
                <span>Basculer sur le Sous-Compte Client</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* MODALE 4 : CRÉER UN SNAPSHOT (WIZARD) */}
      {isCreateSnapshotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">
                Créer un Nouveau Snapshot d’Agence
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateSnapshotOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nom du Modèle / Snapshot *
                </label>
                <input
                  type="text"
                  placeholder="Ex: Pack Cabinet d'Avocats &amp; Conseil v1.0"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Sous-Compte Source de Référence
                </label>
                <select className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:outline-none">
                  <option>Clinique Médicale Abidjan Nord</option>
                  <option>Nexus Immobilier &amp; Promotion</option>
                  <option>OmniDistribution Dakar</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Périmètre des Actifs à Compiler
                </label>
                <div className="space-y-1.5 text-xs text-slate-700">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded text-teal-600" />
                    <span>Tous les Tunnels de Vente &amp; Formulaires</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded text-teal-600" />
                    <span>Automatisations &amp; Workflows Nodaux</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded text-teal-600" />
                    <span>Pipelines d’Opportunités, Étapes &amp; Tags</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="rounded text-teal-600" />
                    <span>Anonymisation automatique des données clients</span>
                  </label>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateSnapshotOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreateSnapshotOpen(false);
                    showToast('Nouveau Snapshot compilé et ajouté au catalogue avec succès.');
                  }}
                  className="px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-xs font-bold text-white shadow-sm transition"
                >
                  Compiler &amp; Enregistrer le Snapshot
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AgencySnapshotsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 max-w-7xl mx-auto flex flex-col items-center justify-center py-16 text-slate-400">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600 mb-2" />
          <p className="text-xs">Chargement du catalogue des snapshots...</p>
        </div>
      }
    >
      <SnapshotsContent />
    </Suspense>
  );
}
