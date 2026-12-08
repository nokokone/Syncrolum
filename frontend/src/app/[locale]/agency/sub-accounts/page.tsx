/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import { useState, useEffect, Suspense, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Building2,
  Search,
  Plus,
  ArrowRightLeft,
  Settings,
  MoreVertical,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Filter,
  ExternalLink,
  Users,
  Layers,
  MapPin,
  Phone,
  Calendar,
  X,
  Loader2,
  Sparkles,
  Copy,
  Check,
  LayoutGrid,
  List,
  AlertCircle,
  Zap,
  TrendingUp,
  Percent,
  Download,
  Shield,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';

interface SubAccount {
  id: string;
  locationId: string;
  name: string;
  legalName?: string;
  businessNiche: string;
  accountType: 'CLIENT' | 'AGENCY_OWN';
  billingMode: 'REGULAR' | 'SAAS';
  status: 'ACTIVE' | 'PAUSED' | 'TRIAL';
  phone?: string;
  website?: string;
  address?: string;
  city: string;
  country: string;
  adminName: string;
  adminEmail: string;
  planName: string;
  snapshotName: string;
  contactsCount: number;
  pipelinesCount: number;
  membersCount: number;
  monthlyRevenue: number;
  usage: {
    smsUsed: number;
    smsLimit: number;
    voiceUsed: number;
    voiceLimit: number;
    aiUsed: number;
    aiLimit: number;
  };
  createdAt: string;
}

const DEFAULT_SUB_ACCOUNTS: SubAccount[] = [
  {
    id: 'sub_1',
    locationId: 'loc_abj_4981',
    name: 'Clinique Médicale Abidjan Nord',
    legalName: 'Clinique Médicale Abidjan Nord SAS',
    businessNiche: 'Santé, Cliniques & Soins',
    accountType: 'CLIENT',
    billingMode: 'SAAS',
    status: 'ACTIVE',
    phone: '+225 07 48 99 21 00',
    website: 'https://clinique-abidjannord.ci',
    city: 'Abidjan',
    country: 'Côte d’Ivoire',
    adminName: 'Dr. Marc Kouassi',
    adminEmail: 'contact@clinique-abidjannord.ci',
    planName: 'Pro Élite',
    snapshotName: 'Pack Clinique, Santé & Praticiens',
    contactsCount: 3420,
    pipelinesCount: 4,
    membersCount: 8,
    monthlyRevenue: 190000,
    usage: {
      smsUsed: 1840,
      smsLimit: 5000,
      voiceUsed: 420,
      voiceLimit: 1000,
      aiUsed: 18400,
      aiLimit: 50000,
    },
    createdAt: '2026-10-12',
  },
  {
    id: 'sub_2',
    locationId: 'loc_abj_1042',
    name: 'Nexus Immobilier & Promotion',
    legalName: 'Nexus Immo Group Côte d’Ivoire',
    businessNiche: 'Immobilier & Promotion',
    accountType: 'CLIENT',
    billingMode: 'SAAS',
    status: 'ACTIVE',
    phone: '+225 07 20 11 22 33',
    website: 'https://nexus-immo.ci',
    city: 'Abidjan',
    country: 'Côte d’Ivoire',
    adminName: 'Salimata Bamba',
    adminEmail: 'direction@nexus-immo.ci',
    planName: 'Entreprise Custom',
    snapshotName: 'Pack BTP, Bâtiment & Chantiers',
    contactsCount: 7850,
    pipelinesCount: 6,
    membersCount: 14,
    monthlyRevenue: 264000,
    usage: {
      smsUsed: 4820,
      smsLimit: 10000,
      voiceUsed: 920,
      voiceLimit: 2500,
      aiUsed: 41200,
      aiLimit: 100000,
    },
    createdAt: '2026-10-18',
  },
  {
    id: 'sub_3',
    locationId: 'loc_dkr_8831',
    name: 'OmniDistribution Dakar',
    legalName: 'Omni Distribution Sénégal SUARL',
    businessNiche: 'Agence Marketing & SaaS',
    accountType: 'CLIENT',
    billingMode: 'SAAS',
    status: 'ACTIVE',
    phone: '+221 77 654 32 10',
    website: 'https://omnidistrib-sn.com',
    city: 'Dakar',
    country: 'Sénégal',
    adminName: 'Cheikh Ndiaye',
    adminEmail: 'c.ndiaye@omnidistrib-sn.com',
    planName: 'Pro Élite',
    snapshotName: 'Pack SaaS B2B & Prestations',
    contactsCount: 4120,
    pipelinesCount: 5,
    membersCount: 6,
    monthlyRevenue: 190000,
    usage: {
      smsUsed: 2100,
      smsLimit: 5000,
      voiceUsed: 310,
      voiceLimit: 1000,
      aiUsed: 23000,
      aiLimit: 50000,
    },
    createdAt: '2026-10-25',
  },
  {
    id: 'sub_4',
    locationId: 'loc_ci_5521',
    name: 'BTP Ivoire Génie Civil',
    legalName: 'BTP Ivoire Génie Civil SA',
    businessNiche: 'BTP & Chantiers',
    accountType: 'CLIENT',
    billingMode: 'REGULAR',
    status: 'ACTIVE',
    phone: '+225 05 77 88 99 00',
    website: 'https://btp-ivoire.ci',
    city: 'Yamoussoukro',
    country: 'Côte d’Ivoire',
    adminName: 'Patrick Touré',
    adminEmail: 'p.toure@btp-ivoire.ci',
    planName: 'Standard Starter',
    snapshotName: 'Pack BTP, Bâtiment & Chantiers',
    contactsCount: 1240,
    pipelinesCount: 3,
    membersCount: 4,
    monthlyRevenue: 120000,
    usage: {
      smsUsed: 420,
      smsLimit: 1000,
      voiceUsed: 95,
      voiceLimit: 250,
      aiUsed: 4100,
      aiLimit: 10000,
    },
    createdAt: '2026-11-02',
  },
  {
    id: 'sub_5',
    locationId: 'loc_abj_6319',
    name: 'Cabinet Dentaire Plateau Santé',
    legalName: 'Plateau Santé Dentisterie SARL',
    businessNiche: 'Santé, Cliniques & Soins',
    accountType: 'CLIENT',
    billingMode: 'SAAS',
    status: 'ACTIVE',
    phone: '+225 07 48 99 21 00',
    website: 'https://plateausante.ci',
    city: 'Abidjan',
    country: 'Côte d’Ivoire',
    adminName: 'Dr. Aïssatou Diallo',
    adminEmail: 'contact@plateausante.ci',
    planName: 'Pro Élite',
    snapshotName: 'Pack Clinique, Santé & Praticiens',
    contactsCount: 1890,
    pipelinesCount: 3,
    membersCount: 5,
    monthlyRevenue: 190000,
    usage: {
      smsUsed: 890,
      smsLimit: 2500,
      voiceUsed: 180,
      voiceLimit: 500,
      aiUsed: 8200,
      aiLimit: 25000,
    },
    createdAt: '2026-11-10',
  },
  {
    id: 'sub_6',
    locationId: 'loc_abj_2290',
    name: 'Garage Mécanique Express Pro',
    legalName: 'Express Pro Auto Services',
    businessNiche: 'Automobile & Flottes',
    accountType: 'CLIENT',
    billingMode: 'REGULAR',
    status: 'TRIAL',
    phone: '+225 05 12 34 56 78',
    website: 'https://garage-express.ci',
    city: 'Abidjan',
    country: 'Côte d’Ivoire',
    adminName: 'Moussa Konan',
    adminEmail: 'contact@garage-express.ci',
    planName: 'Standard Starter',
    snapshotName: 'Métiers & Services Auto',
    contactsCount: 450,
    pipelinesCount: 2,
    membersCount: 3,
    monthlyRevenue: 120000,
    usage: {
      smsUsed: 120,
      smsLimit: 1000,
      voiceUsed: 20,
      voiceLimit: 250,
      aiUsed: 1200,
      aiLimit: 10000,
    },
    createdAt: '2026-11-20',
  },
];

const AVAILABLE_SNAPSHOTS = [
  {
    id: 'snap_b2b',
    name: 'Pack SaaS B2B & Prestations',
    desc: '14 workflows, 3 tunnels, CRM complet & qualification leads',
    industry: 'Services B2B',
  },
  {
    id: 'snap_btp',
    name: 'Pack BTP, Bâtiment & Chantiers',
    desc: 'Suivi chantiers, devis, relances WhatsApp & coordination',
    industry: 'Construction',
  },
  {
    id: 'snap_health',
    name: 'Pack Clinique, Santé & Praticiens',
    desc: 'DMP 360, agenda médical, rappels SMS & triage',
    industry: 'Santé',
  },
  {
    id: 'snap_auto',
    name: 'Métiers & Services Auto',
    desc: 'Prise de rendez-vous garage, suivi atelier & relances devis',
    industry: 'Automobile',
  },
  {
    id: 'snap_pme',
    name: 'Artisans & PME Locales Standard',
    desc: 'Gestion omnicanale simple, avis Google & facturation Wave',
    industry: 'Artisanat',
  },
  {
    id: 'blank',
    name: 'Espace Vierge Standard',
    desc: 'Espace multi-tenant sans automatisation ni tunnel pré-chargé',
    industry: 'Général',
  },
];

function SubAccountsListContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [subAccounts, setSubAccounts] = useState<SubAccount[]>(DEFAULT_SUB_ACCOUNTS);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'TABLE' | 'CARDS'>('TABLE');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [planFilter, setPlanFilter] = useState('ALL');
  const [snapshotFilter, setSnapshotFilter] = useState('ALL');
  const [regionFilter, setRegionFilter] = useState('ALL');
  const [showAgencyOwn, setShowAgencyOwn] = useState(true);

  // Batch selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals state
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [isConversionModalOpen, setIsConversionModalOpen] = useState(false);
  const [conversionTarget, setConversionTarget] = useState<'AUD-ABJ-8921' | 'PRSP-ABJ-8941' | null>(
    null,
  );
  const [notificationMsg, setNotificationMsg] = useState<string | null>(null);

  // Wizard form data
  const [wizardForm, setWizardForm] = useState({
    name: '',
    legalName: '',
    businessNiche: 'Agence Marketing & SaaS',
    accountType: 'CLIENT' as 'CLIENT' | 'AGENCY_OWN',
    adminName: '',
    adminEmail: '',
    phone: '',
    city: 'Abidjan',
    country: 'Côte d’Ivoire',
    currency: 'XOF',
    selectedSnapshotId: 'snap_b2b',
    planName: 'Pro Élite',
    monthlyPrice: 190000,
    rebillingSmsCoeff: 1.5,
    rebillingVoiceCoeff: 1.4,
    rebillingAiCoeff: 1.6,
    immediateDeploy: true,
  });

  // Watch query params for creation or conversion modal
  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      setIsWizardOpen(true);
      setWizardStep(1);
    }
    const convertParam = searchParams.get('convert');
    if (convertParam === 'AUD-ABJ-8921' || convertParam === 'PRSP-ABJ-8941') {
      setConversionTarget(convertParam);
      setIsConversionModalOpen(true);
    }
  }, [searchParams]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const showToast = (msg: string) => {
    setNotificationMsg(msg);
    setTimeout(() => setNotificationMsg(null), 3500);
  };

  // Filtered sub-accounts
  const filteredAccounts = useMemo(() => {
    return subAccounts.filter((acc) => {
      if (!showAgencyOwn && acc.accountType === 'AGENCY_OWN') return false;
      if (statusFilter !== 'ALL' && acc.status !== statusFilter) return false;
      if (planFilter !== 'ALL' && acc.planName !== planFilter) return false;
      if (snapshotFilter !== 'ALL' && !acc.snapshotName.includes(snapshotFilter)) return false;
      if (regionFilter !== 'ALL' && !acc.city.toLowerCase().includes(regionFilter.toLowerCase()))
        return false;
      if (search) {
        const query = search.toLowerCase();
        const matchesName = acc.name.toLowerCase().includes(query);
        const matchesLoc = acc.locationId.toLowerCase().includes(query);
        const matchesAdmin =
          acc.adminName.toLowerCase().includes(query) ||
          acc.adminEmail.toLowerCase().includes(query);
        const matchesCity = acc.city.toLowerCase().includes(query);
        if (!matchesName && !matchesLoc && !matchesAdmin && !matchesCity) return false;
      }
      return true;
    });
  }, [subAccounts, showAgencyOwn, statusFilter, planFilter, snapshotFilter, regionFilter, search]);

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredAccounts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredAccounts.map((a) => a.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleBatchAction = (action: 'PAUSE' | 'RESUME' | 'EXPORT') => {
    if (action === 'PAUSE') {
      setSubAccounts((prev) =>
        prev.map((acc) => (selectedIds.includes(acc.id) ? { ...acc, status: 'PAUSED' } : acc)),
      );
      showToast(`${selectedIds.length} sous-comptes mis en pause.`);
    } else if (action === 'RESUME') {
      setSubAccounts((prev) =>
        prev.map((acc) => (selectedIds.includes(acc.id) ? { ...acc, status: 'ACTIVE' } : acc)),
      );
      showToast(`${selectedIds.length} sous-comptes réactivés.`);
    } else if (action === 'EXPORT') {
      showToast(`Export CSV des ${selectedIds.length} comptes généré.`);
    }
    setSelectedIds([]);
  };

  const handleSwitchToSubAccount = async (subAccountId: string) => {
    try {
      const res = await fetch('/api/syncrolum/agency/context/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: 'SUB_ACCOUNT', subAccountId }),
      });
      if (res.ok) {
        const json = await res.json();
        window.location.href = json.redirectUrl || '/fr/app/dashboard';
        return;
      }
    } catch (e) {
      // Local fallback
    }
    window.location.href = '/fr/app/dashboard';
  };

  const handleCreateSubAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wizardForm.name.trim()) return;

    const newAcc: SubAccount = {
      id: `sub_${Date.now()}`,
      locationId: `loc_${wizardForm.city.slice(0, 3).toLowerCase()}_${Math.floor(1000 + Math.random() * 9000)}`,
      name: wizardForm.name,
      legalName: wizardForm.legalName || wizardForm.name,
      businessNiche: wizardForm.businessNiche,
      accountType: wizardForm.accountType,
      billingMode: 'SAAS',
      status: 'ACTIVE',
      phone: wizardForm.phone,
      city: wizardForm.city,
      country: wizardForm.country,
      adminName: wizardForm.adminName || 'Administrateur Principal',
      adminEmail: wizardForm.adminEmail || 'admin@entreprise.ci',
      planName: wizardForm.planName,
      snapshotName:
        AVAILABLE_SNAPSHOTS.find((s) => s.id === wizardForm.selectedSnapshotId)?.name ||
        'Pack SaaS B2B',
      contactsCount: 0,
      pipelinesCount: 3,
      membersCount: 1,
      monthlyRevenue: wizardForm.monthlyPrice,
      usage: {
        smsUsed: 0,
        smsLimit: 5000,
        voiceUsed: 0,
        voiceLimit: 1000,
        aiUsed: 0,
        aiLimit: 50000,
      },
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setSubAccounts([newAcc, ...subAccounts]);
    setIsWizardOpen(false);
    showToast(`Sous-compte « ${newAcc.name} » provisionné avec succès en 42s.`);
  };

  const handleExecuteConversion = (target: 'AUD-ABJ-8921' | 'PRSP-ABJ-8941') => {
    if (target === 'AUD-ABJ-8921') {
      const converted: SubAccount = {
        id: `sub_dentaire_${Date.now()}`,
        locationId: 'loc_abj_8921',
        name: 'Clinique Dentaire Plateau Santé',
        legalName: 'Plateau Santé Dentisterie SARL',
        businessNiche: 'Santé, Cliniques & Soins',
        accountType: 'CLIENT',
        billingMode: 'SAAS',
        status: 'ACTIVE',
        phone: '+225 07 48 99 21 00',
        website: 'https://plateausante.ci',
        city: 'Abidjan',
        country: 'Côte d’Ivoire',
        adminName: 'Dr. Aïssatou Diallo',
        adminEmail: 'contact@plateausante.ci',
        planName: 'Pro Élite',
        snapshotName: 'Pack Clinique, Santé & Praticiens',
        contactsCount: 420,
        pipelinesCount: 3,
        membersCount: 4,
        monthlyRevenue: 190000,
        usage: {
          smsUsed: 50,
          smsLimit: 5000,
          voiceUsed: 15,
          voiceLimit: 1000,
          aiUsed: 1200,
          aiLimit: 50000,
        },
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setSubAccounts([converted, ...subAccounts]);
      setIsConversionModalOpen(false);
      showToast('Clinique Dentaire Plateau Santé convertie avec succès en sous-compte actif !');
    } else {
      const converted: SubAccount = {
        id: `sub_garage_${Date.now()}`,
        locationId: 'loc_abj_8941',
        name: 'Garage Mécanique Express Pro',
        legalName: 'Express Pro Auto Services SARL',
        businessNiche: 'Automobile & Flottes',
        accountType: 'CLIENT',
        billingMode: 'SAAS',
        status: 'ACTIVE',
        phone: '+225 05 12 34 56 78',
        website: 'https://garage-express.ci',
        city: 'Abidjan',
        country: 'Côte d’Ivoire',
        adminName: 'Moussa Konan',
        adminEmail: 'contact@garage-express.ci',
        planName: 'Standard Starter',
        snapshotName: 'Métiers & Services Auto',
        contactsCount: 180,
        pipelinesCount: 2,
        membersCount: 2,
        monthlyRevenue: 120000,
        usage: {
          smsUsed: 30,
          smsLimit: 2500,
          voiceUsed: 10,
          voiceLimit: 500,
          aiUsed: 400,
          aiLimit: 25000,
        },
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setSubAccounts([converted, ...subAccounts]);
      setIsConversionModalOpen(false);
      showToast('Garage Mécanique Express Pro converti avec succès en sous-compte actif !');
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Toast Notification */}
      {notificationMsg && (
        <div className="fixed top-6 right-6 z-50 bg-teal-900 border border-teal-500 text-teal-100 px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{notificationMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Gestion des Sous-Comptes Clients
            </h1>
            <span className="rounded-full bg-teal-50 border border-teal-200/80 px-2.5 py-0.5 text-[10px] font-bold text-teal-800 uppercase tracking-wider">
              Flotte Multi-Tenant
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Pilotez l’ensemble des espaces de vos clients, suivez la consommation télécom &amp; IA
            et déployez des snapshots en 1-clic.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setConversionTarget('AUD-ABJ-8921');
              setIsConversionModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-600/40 bg-teal-50/60 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100 transition"
          >
            <Sparkles className="h-3.5 w-3.5 text-teal-600" />
            <span>Convertir Prospect (#8921)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsWizardOpen(true);
              setWizardStep(1);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition"
          >
            <Plus className="h-4 w-4" />
            <span>Nouveau Sous-Compte</span>
          </button>
        </div>
      </div>

      {/* 4 Cartes Analytiques (KPIs) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Total Sous-Comptes
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Building2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">48</span>
            <span className="text-xs font-semibold text-emerald-600">+4 ce mois</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">42 actifs • 4 en pause • 2 en essai</p>
        </div>

        {/* KPI 2 */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              MRR Revente Flotte
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
              14 850 000 XOF
            </span>
            <span className="text-xs font-semibold text-emerald-600">+18.4%</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Projection ARR : 178.2M XOF</p>
        </div>

        {/* KPI 3 */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Activation &amp; Rétention
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Percent className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">94,8%</span>
            <span className="text-xs font-semibold text-emerald-600">SLA 99.98%</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Taux de churn mensuel : 1.2%</p>
        </div>

        {/* KPI 4 */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Télécoms &amp; IA Rebillés
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Zap className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
              1 420 500 XOF
            </span>
            <span className="text-xs font-semibold text-teal-700">Marge 64%</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">SMS, WebRTC VoIP &amp; Agents IA</p>
        </div>
      </div>

      {/* Barre de Recherche, Filtres & Vue Switcher */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Recherche textuelle avec badge ⌘K */}
          <div className="relative flex-1">
            <Search className="absolute start-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom, Location ID, gérant, ville ou email..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 ps-9 pe-12 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none transition"
            />
            <kbd className="absolute end-2.5 top-2.5 text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 font-mono">
              ⌘K
            </kbd>
          </div>

          {/* Filtres déroulants */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Statut */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-teal-500 focus:outline-none"
            >
              <option value="ALL">Tous les statuts ({subAccounts.length})</option>
              <option value="ACTIVE">Actifs uniquement</option>
              <option value="PAUSED">En pause</option>
              <option value="TRIAL">En essai gratuit</option>
            </select>

            {/* Forfait */}
            <select
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-teal-500 focus:outline-none"
            >
              <option value="ALL">Tous les forfaits</option>
              <option value="Standard Starter">Standard Starter</option>
              <option value="Pro Élite">Pro Élite</option>
              <option value="Entreprise Custom">Entreprise Custom</option>
            </select>

            {/* Région */}
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-teal-500 focus:outline-none"
            >
              <option value="ALL">Toutes les régions</option>
              <option value="Abidjan">Abidjan (CI)</option>
              <option value="Dakar">Dakar (SN)</option>
              <option value="Yamoussoukro">Yamoussoukro (CI)</option>
            </select>

            {/* Comptes Agence Toggle */}
            <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none px-2 py-1 bg-slate-50 rounded-lg border border-slate-200">
              <input
                type="checkbox"
                checked={showAgencyOwn}
                onChange={(e) => setShowAgencyOwn(e.target.checked)}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span>Comptes internes agence</span>
            </label>

            {/* Switcher Vue Tableau / Cartes */}
            <div className="flex items-center border border-slate-200 rounded-lg p-0.5 bg-slate-50">
              <button
                type="button"
                onClick={() => setViewMode('TABLE')}
                title="Vue Tableau haute densité"
                className={`p-1.5 rounded-md transition ${
                  viewMode === 'TABLE'
                    ? 'bg-white text-teal-700 shadow-xs'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('CARDS')}
                title="Vue Cartes empilées"
                className={`p-1.5 rounded-md transition ${
                  viewMode === 'CARDS'
                    ? 'bg-white text-teal-700 shadow-xs'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Barre d'actions groupées si sélection */}
        {selectedIds.length > 0 && (
          <div className="flex items-center justify-between bg-teal-50 border border-teal-200/80 rounded-lg px-4 py-2 text-xs animate-in fade-in">
            <span className="font-bold text-teal-900">
              {selectedIds.length} sous-compte{selectedIds.length > 1 ? 's' : ''} sélectionné
              {selectedIds.length > 1 ? 's' : ''}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleBatchAction('PAUSE')}
                className="px-2.5 py-1 rounded bg-amber-100 text-amber-800 font-semibold hover:bg-amber-200 transition"
              >
                Mettre en pause
              </button>
              <button
                type="button"
                onClick={() => handleBatchAction('RESUME')}
                className="px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 font-semibold hover:bg-emerald-200 transition"
              >
                Réactiver
              </button>
              <button
                type="button"
                onClick={() => handleBatchAction('EXPORT')}
                className="px-2.5 py-1 rounded bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition"
              >
                Exporter CSV
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-slate-500 hover:text-slate-800 underline ms-2"
              >
                Désélectionner
              </button>
            </div>
          </div>
        )}
      </div>

      {/* VUE 1 : TABLEAU HAUTE DENSITÉ */}
      {viewMode === 'TABLE' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-3 w-10">
                    <input
                      type="checkbox"
                      checked={
                        selectedIds.length === filteredAccounts.length &&
                        filteredAccounts.length > 0
                      }
                      onChange={toggleSelectAll}
                      className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                  </th>
                  <th className="py-3 px-4">Entreprise &amp; Gérant</th>
                  <th className="py-3 px-3">Location ID</th>
                  <th className="py-3 px-3">Forfait &amp; MRR</th>
                  <th className="py-3 px-3">Snapshot Déployé</th>
                  <th className="py-3 px-4">Quotas d&apos;Usage (SMS / Voix / IA)</th>
                  <th className="py-3 px-3">Statut</th>
                  <th className="py-3 px-4 text-end">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAccounts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      Aucun sous-compte ne correspond aux filtres appliqués.
                    </td>
                  </tr>
                ) : (
                  filteredAccounts.map((account) => {
                    const isSelected = selectedIds.includes(account.id);
                    const smsPercent = Math.round(
                      (account.usage.smsUsed / account.usage.smsLimit) * 100,
                    );
                    const voicePercent = Math.round(
                      (account.usage.voiceUsed / account.usage.voiceLimit) * 100,
                    );
                    const aiPercent = Math.round(
                      (account.usage.aiUsed / account.usage.aiLimit) * 100,
                    );

                    return (
                      <tr
                        key={account.id}
                        className={`hover:bg-slate-50/80 transition ${
                          isSelected ? 'bg-teal-50/30' : ''
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-3 px-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectOne(account.id)}
                            className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                          />
                        </td>

                        {/* Entreprise & Gérant */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-100 font-bold text-teal-800 text-xs">
                              {account.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 truncate">
                                {account.name}
                              </div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                                <span>{account.adminName}</span>
                                <span>•</span>
                                <span>{account.city}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Location ID avec Copie */}
                        <td className="py-3 px-3">
                          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            <span>{account.locationId}</span>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(account.locationId)}
                              title="Copier le Location ID"
                              className="text-slate-400 hover:text-slate-900"
                            >
                              {copiedId === account.locationId ? (
                                <Check className="h-3 w-3 text-emerald-600" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                        </td>

                        {/* Forfait & MRR */}
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{account.planName}</div>
                          <div className="text-[11px] font-mono text-teal-700 tabular-nums">
                            {account.monthlyRevenue.toLocaleString()} XOF/m
                          </div>
                        </td>

                        {/* Snapshot */}
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 border border-slate-200 truncate max-w-[180px]">
                            <Layers className="h-3 w-3 text-teal-600 shrink-0" />
                            <span className="truncate">{account.snapshotName}</span>
                          </span>
                        </td>

                        {/* Quotas d'usage (Barres triples) */}
                        <td className="py-3 px-4">
                          <div className="space-y-1 w-44">
                            {/* SMS */}
                            <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                              <span>SMS ({smsPercent}%)</span>
                              <span className="tabular-nums">
                                {account.usage.smsUsed}/{account.usage.smsLimit}
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full bg-teal-600 rounded-full"
                                style={{ width: `${Math.min(smsPercent, 100)}%` }}
                              />
                            </div>

                            {/* Voix & IA */}
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-0.5">
                              <span>Voix {voicePercent}%</span>
                              <span>IA {aiPercent}%</span>
                            </div>
                          </div>
                        </td>

                        {/* Statut */}
                        <td className="py-3 px-3">
                          {account.status === 'ACTIVE' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="h-3 w-3" />
                              Actif
                            </span>
                          )}
                          {account.status === 'PAUSED' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200">
                              <PauseCircle className="h-3 w-3" />
                              En pause
                            </span>
                          )}
                          {account.status === 'TRIAL' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700 border border-teal-200">
                              <Sparkles className="h-3 w-3" />
                              Essai (3j)
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-end">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleSwitchToSubAccount(account.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-700 hover:bg-teal-100 border border-teal-200 transition"
                            >
                              <ArrowRightLeft className="h-3 w-3" />
                              <span>Basculer</span>
                            </button>
                            <Link
                              href={`/fr/agency/sub-accounts/${account.id}`}
                              className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
                              title="Gérer les paramètres du sous-compte"
                            >
                              <Settings className="h-4 w-4" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>
              Affichage de <strong className="text-slate-900">{filteredAccounts.length}</strong> sur{' '}
              <strong className="text-slate-900">{subAccounts.length}</strong> sous-comptes
            </span>
            <div className="flex items-center gap-1 font-mono text-[11px]">
              <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-teal-700 font-bold">
                1
              </span>
              <span className="px-2 py-0.5 text-slate-400">Page 1/1</span>
            </div>
          </div>
        </div>
      )}

      {/* VUE 2 : CARTES EMPILÉES */}
      {viewMode === 'CARDS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAccounts.map((account) => {
            const isSelected = selectedIds.includes(account.id);
            const isPaused = account.status === 'PAUSED';

            return (
              <div
                key={account.id}
                className={`relative flex flex-col justify-between rounded-xl border bg-white p-5 shadow-xs transition hover:shadow-md ${
                  isSelected
                    ? 'border-teal-500 ring-2 ring-teal-500/20'
                    : isPaused
                      ? 'border-amber-200 bg-amber-50/10'
                      : 'border-slate-200 hover:border-teal-300'
                }`}
              >
                <div>
                  {/* Top Header Card */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(account.id)}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 mt-1"
                      />
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-100 font-bold text-teal-800 text-sm">
                        {account.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-bold text-slate-900 text-sm">
                          {account.name}
                        </h3>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3 w-3 text-slate-400" />
                          {account.city}, {account.country}
                        </p>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        account.status === 'ACTIVE'
                          ? 'bg-emerald-100 text-emerald-800'
                          : account.status === 'PAUSED'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-teal-100 text-teal-800'
                      }`}
                    >
                      {account.status === 'ACTIVE'
                        ? 'Actif'
                        : account.status === 'PAUSED'
                          ? 'En pause'
                          : 'Essai'}
                    </span>
                  </div>

                  {/* Location ID & Snapshot badge */}
                  <div className="mt-3.5 flex items-center justify-between text-xs pt-3 border-t border-slate-100">
                    <span className="font-mono text-[11px] text-slate-500">
                      {account.locationId}
                    </span>
                    <span className="font-semibold text-teal-700">{account.planName}</span>
                  </div>

                  {/* 3 Metrics */}
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-xs border border-slate-100">
                    <div>
                      <p className="text-[10px] text-slate-400">Contacts</p>
                      <p className="font-bold text-slate-800 tabular-nums">
                        {account.contactsCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Pipelines</p>
                      <p className="font-bold text-slate-800 tabular-nums">
                        {account.pipelinesCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Revenu/m</p>
                      <p className="font-bold text-teal-700 font-mono text-[11px] tabular-nums">
                        {Math.round(account.monthlyRevenue / 1000)}k XOF
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bottom Actions Card */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleSwitchToSubAccount(account.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-100 border border-teal-200 transition"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                    <span>Basculer</span>
                  </button>

                  <Link
                    href={`/fr/agency/sub-accounts/${account.id}`}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                  >
                    <Settings className="h-3.5 w-3.5 text-slate-400" />
                    <span>Gérer</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Carte Basse : Automatisation du Provisioning de Snapshot */}
      <div className="rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-900 via-slate-900 to-slate-950 p-6 text-white shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/20 border border-teal-400/30 px-3 py-0.5 text-[10px] font-bold text-teal-300 uppercase tracking-wider">
            <Sparkles className="h-3 w-3 text-emerald-400" />
            <span>Moteur de Provisioning Automatique 1-Clic</span>
          </div>
          <h3 className="text-base font-bold text-white">
            Déploiement complet d’un sous-compte client en 42 secondes
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Chaque nouveau sous-compte est automatiquement instancié avec son isolation PostgreSQL
            Neon, ses pipelines de closing, ses formulaires pré-remplis, son agent IA de triage et
            sa passerelle WhatsApp Cloud API opérationnelle.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsWizardOpen(true);
            setWizardStep(2);
          }}
          className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 px-5 py-2.5 text-xs font-bold text-slate-950 transition shadow-lg"
        >
          <span>Créer avec Snapshot</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* MODALE WIZARD 3 ÉTAPES : CRÉATION DE SOUS-COMPTE */}
      {isWizardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900">
                    {wizardStep === 1 && 'Étape 1/3 : Entreprise & Gérant'}
                    {wizardStep === 2 && 'Étape 2/3 : Attribution du Snapshot Métier'}
                    {wizardStep === 3 && 'Étape 3/3 : Forfait SaaS & Revente Télécoms'}
                  </h2>
                  <span className="rounded bg-teal-100 text-teal-800 text-[10px] font-extrabold px-1.5 py-0.5">
                    {wizardStep}/3
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Initialisation multi-tenant souveraine pour votre client.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsWizardOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Stepper Progress Bar */}
            <div className="h-1.5 w-full bg-slate-100">
              <div
                className="h-full bg-teal-600 transition-all duration-300"
                style={{ width: `${(wizardStep / 3) * 100}%` }}
              />
            </div>

            {/* Modal Body */}
            <form
              onSubmit={handleCreateSubAccount}
              className="p-6 space-y-4 overflow-y-auto flex-1"
            >
              {/* ÉTAPE 1 : Informations légales & Gérant */}
              {wizardStep === 1 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nom de l’Entreprise *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Clinique Dentaire Ivoire"
                        value={wizardForm.name}
                        onChange={(e) => setWizardForm({ ...wizardForm, name: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Raison Sociale / Nom Légal
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Ivoire Santé Dentaire SAS"
                        value={wizardForm.legalName}
                        onChange={(e) =>
                          setWizardForm({ ...wizardForm, legalName: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nom du Gérant Principal *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Dr. Aïssatou Diallo"
                        value={wizardForm.adminName}
                        onChange={(e) =>
                          setWizardForm({ ...wizardForm, adminName: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Email Professionnel *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="Ex: contact@ivoire-sante.ci"
                        value={wizardForm.adminEmail}
                        onChange={(e) =>
                          setWizardForm({ ...wizardForm, adminEmail: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Téléphone WhatsApp Business
                      </label>
                      <input
                        type="tel"
                        placeholder="+225 07 48 99 21 00"
                        value={wizardForm.phone}
                        onChange={(e) => setWizardForm({ ...wizardForm, phone: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Ville &amp; Pays
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={wizardForm.city}
                          onChange={(e) => setWizardForm({ ...wizardForm, city: e.target.value })}
                          className="w-1/2 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                          placeholder="Ville"
                        />
                        <input
                          type="text"
                          value={wizardForm.country}
                          onChange={(e) =>
                            setWizardForm({ ...wizardForm, country: e.target.value })
                          }
                          className="w-1/2 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                          placeholder="Pays"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg bg-teal-50 p-3 border border-teal-100 flex items-center justify-between text-xs text-teal-900">
                    <span className="font-semibold">Type de Sous-Compte :</span>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="accType"
                          checked={wizardForm.accountType === 'CLIENT'}
                          onChange={() => setWizardForm({ ...wizardForm, accountType: 'CLIENT' })}
                          className="text-teal-600 focus:ring-teal-500"
                        />
                        <span>Compte Client (Revente)</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="accType"
                          checked={wizardForm.accountType === 'AGENCY_OWN'}
                          onChange={() =>
                            setWizardForm({ ...wizardForm, accountType: 'AGENCY_OWN' })
                          }
                          className="text-teal-600 focus:ring-teal-500"
                        />
                        <span>Compte Interne Agence</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* ÉTAPE 2 : Choix du Snapshot Métier */}
              {wizardStep === 2 && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500">
                    Sélectionnez le Snapshot à déployer pour pré-configurer instantanément
                    l’ensemble des pipelines, formulaires et automatisations.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {AVAILABLE_SNAPSHOTS.map((snap) => {
                      const isSelected = wizardForm.selectedSnapshotId === snap.id;
                      return (
                        <div
                          key={snap.id}
                          onClick={() =>
                            setWizardForm({ ...wizardForm, selectedSnapshotId: snap.id })
                          }
                          className={`cursor-pointer rounded-xl border p-3.5 transition ${
                            isSelected
                              ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-600'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs font-bold text-slate-900">{snap.name}</span>
                            <span className="text-[10px] text-teal-800 bg-teal-100 px-1.5 py-0.2 rounded font-semibold">
                              {snap.industry}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 leading-relaxed">{snap.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ÉTAPE 3 : Forfait & Grille de Rebilling */}
              {wizardStep === 3 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      Forfait SaaS souscrit par le client
                    </label>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { name: 'Standard Starter', price: 120000, desc: 'Usage PME 1-3 postes' },
                        { name: 'Pro Élite', price: 190000, desc: 'Tunnels & IA avancés' },
                        {
                          name: 'Entreprise Custom',
                          price: 264000,
                          desc: 'Flottes & Quotas étendus',
                        },
                      ].map((plan) => (
                        <div
                          key={plan.name}
                          onClick={() =>
                            setWizardForm({
                              ...wizardForm,
                              planName: plan.name,
                              monthlyPrice: plan.price,
                            })
                          }
                          className={`cursor-pointer rounded-xl border p-3 text-center transition ${
                            wizardForm.planName === plan.name
                              ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-600'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="text-xs font-bold text-slate-900">{plan.name}</div>
                          <div className="text-sm font-mono font-bold text-teal-700 mt-1 tabular-nums">
                            {plan.price.toLocaleString()} XOF
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{plan.desc}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Coefficients de Rebilling */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">
                        Coefficients de Revente Télécoms &amp; IA
                      </span>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                        Marge Agence Automatique
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-3 text-xs">
                      <div>
                        <span className="text-[11px] text-slate-500">Marge SMS</span>
                        <div className="font-bold text-slate-800 mt-0.5">
                          x{wizardForm.rebillingSmsCoeff} (50% marge)
                        </div>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500">Marge VoIP</span>
                        <div className="font-bold text-slate-800 mt-0.5">
                          x{wizardForm.rebillingVoiceCoeff} (40% marge)
                        </div>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500">Marge Agents IA</span>
                        <div className="font-bold text-slate-800 mt-0.5">
                          x{wizardForm.rebillingAiCoeff} (60% marge)
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal Footer Controls */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                {wizardStep > 1 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep((prev) => (prev - 1) as any)}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                  >
                    ← Retour
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsWizardOpen(false)}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Annuler
                  </button>
                )}

                {wizardStep < 3 ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (wizardStep === 1 && !wizardForm.name.trim()) {
                        showToast('Veuillez renseigner le nom de l’entreprise.');
                        return;
                      }
                      setWizardStep((prev) => (prev + 1) as any);
                    }}
                    className="rounded-lg bg-teal-600 hover:bg-teal-700 px-5 py-2 text-xs font-bold text-white shadow-sm transition"
                  >
                    Suivant →
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 px-6 py-2.5 text-xs font-bold text-white shadow-md transition"
                  >
                    <Check className="h-4 w-4" />
                    <span>Créer &amp; Déployer le Sous-Compte</span>
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODALE DE CONVERSION PROSPECT (#AUD-ABJ-8921 & #PRSP-ABJ-8941) */}
      {isConversionModalOpen && conversionTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  {conversionTarget === 'AUD-ABJ-8921'
                    ? 'Conversion Prospect : Clinique Dentaire Plateau Santé (#8921)'
                    : 'Conversion Prospect : Garage Mécanique Express Pro (#8941)'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsConversionModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4">
              {conversionTarget === 'AUD-ABJ-8921' ? (
                <>
                  <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">
                        Score d&apos;Audit Initial
                      </span>
                      <span className="text-xs font-mono font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                        34 / 100 (Critique)
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Failles détectées : Fiche Google Business orpheline non revendiquée, absence
                      totale de rappels SMS de rendez-vous, site web mobile non responsive.
                    </p>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Contact Principal :</span>
                      <span className="font-semibold text-slate-900">Dr. Aïssatou Diallo</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Téléphone Détecté :</span>
                      <span className="font-mono text-slate-900">+225 07 48 99 21 00</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Snapshot Recommandé :</span>
                      <span className="font-bold text-teal-700">
                        Pack Clinique, Santé &amp; Praticiens
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Forfait Recommandé :</span>
                      <span className="font-bold text-slate-900">Pro Élite (190 000 XOF/m)</span>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">
                        Score d&apos;Audit Initial
                      </span>
                      <span className="text-xs font-mono font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                        42 / 100 (Faible)
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Failles détectées : Absence de prise de rendez-vous en ligne, zéros relances
                      devis par WhatsApp, perte estimée de 38% des prospects atelier.
                    </p>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Gérant Atelier :</span>
                      <span className="font-semibold text-slate-900">Moussa Konan</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Téléphone Détecté :</span>
                      <span className="font-mono text-slate-900">+225 05 12 34 56 78</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Snapshot Recommandé :</span>
                      <span className="font-bold text-teal-700">Métiers &amp; Services Auto</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Forfait Recommandé :</span>
                      <span className="font-bold text-slate-900">
                        Standard Starter (120 000 XOF/m)
                      </span>
                    </div>
                  </div>
                </>
              )}

              {/* Action */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsConversionModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => handleExecuteConversion(conversionTarget)}
                  className="px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-xs font-bold text-white shadow-sm transition"
                >
                  Valider et Déployer le Sous-Compte Immédiatement
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SubAccountsListPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 max-w-7xl mx-auto flex flex-col items-center justify-center py-16 text-slate-400">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600 mb-2" />
          <p className="text-xs">Chargement de la flotte sous-comptes...</p>
        </div>
      }
    >
      <SubAccountsListContent />
    </Suspense>
  );
}
