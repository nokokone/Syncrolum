/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState, useEffect, Suspense, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Target,
  Plus,
  Search,
  Sparkles,
  ExternalLink,
  Building2,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  TrendingUp,
  ArrowRight,
  Loader2,
  X,
  FileText,
  AlertTriangle,
  Globe,
  Smartphone,
  ShieldAlert,
  Send,
  Zap,
  Clock,
  Eye,
  Check,
  Copy,
  Layers,
  ChevronRight,
  Filter,
  BarChart3,
  Sliders,
  Share2,
  Download,
  AlertCircle,
  MessageSquare,
} from 'lucide-react';

interface ProspectItem {
  id: string;
  code: string;
  businessName: string;
  category: string;
  address: string;
  city: string;
  phone: string;
  email?: string;
  website?: string;
  gbpStatus: 'UNCLAIMED' | 'CLAIMED';
  mobileResponsive: boolean;
  loadSpeedSeconds: number;
  sslSecure: boolean;
  trackingPixelsDetected: boolean;
  auditScore: number;
  status: 'NEW' | 'CONTACTED' | 'ENGAGED' | 'CONVERTED';
}

const DEFAULT_PROSPECTS: ProspectItem[] = [
  {
    id: 'prsp_1',
    code: '#AUD-ABJ-8921',
    businessName: 'Clinique Dentaire Plateau Santé',
    category: 'Cliniques & Soins',
    address: 'Boulevard de la République, Le Plateau',
    city: 'Abidjan',
    phone: '+225 07 48 99 21 00',
    email: 'contact@plateausante.ci',
    website: 'https://plateausante.ci',
    gbpStatus: 'UNCLAIMED',
    mobileResponsive: false,
    loadSpeedSeconds: 4.2,
    sslSecure: true,
    trackingPixelsDetected: false,
    auditScore: 34,
    status: 'NEW',
  },
  {
    id: 'prsp_2',
    code: '#PRSP-ABJ-8941',
    businessName: 'Garage Mécanique Express Pro',
    category: 'Automobile & Flottes',
    address: 'Zone Industrielle de Koumassi, Rue des Ateliers',
    city: 'Abidjan',
    phone: '+225 05 12 34 56 78',
    email: 'contact@garage-express.ci',
    website: 'https://garage-express.ci',
    gbpStatus: 'UNCLAIMED',
    mobileResponsive: false,
    loadSpeedSeconds: 5.1,
    sslSecure: false,
    trackingPixelsDetected: false,
    auditScore: 42,
    status: 'NEW',
  },
  {
    id: 'prsp_3',
    code: '#AUD-ABJ-5510',
    businessName: 'Cabinet Notarial Cocody Ambassades',
    category: 'Juridique & Cabinets',
    address: 'Rue des Ambassades, Cocody',
    city: 'Abidjan',
    phone: '+225 07 10 20 30 40',
    email: 'notaire@cocody-ambassades.ci',
    website: 'https://notaire-cocody.ci',
    gbpStatus: 'CLAIMED',
    mobileResponsive: true,
    loadSpeedSeconds: 1.4,
    sslSecure: true,
    trackingPixelsDetected: true,
    auditScore: 78,
    status: 'ENGAGED',
  },
  {
    id: 'prsp_4',
    code: '#AUD-ABJ-3142',
    businessName: 'BTP Ivoire Génie & Construction',
    category: 'BTP & Construction',
    address: 'Boulevard Valéry Giscard d’Estaing, Marcory',
    city: 'Abidjan',
    phone: '+225 05 55 66 77 88',
    email: 'contact@btp-ivoire-genie.ci',
    website: 'https://btp-ivoire-genie.ci',
    gbpStatus: 'UNCLAIMED',
    mobileResponsive: false,
    loadSpeedSeconds: 4.8,
    sslSecure: true,
    trackingPixelsDetected: false,
    auditScore: 48,
    status: 'NEW',
  },
  {
    id: 'prsp_5',
    code: '#AUD-DKR-7720',
    businessName: 'Clinique Pédiatrique Fann',
    category: 'Cliniques & Soins',
    address: 'Avenue Cheikh Anta Diop, Fann',
    city: 'Dakar',
    phone: '+221 33 825 00 11',
    email: 'accueil@pediatrie-fann.sn',
    website: 'https://pediatrie-fann.sn',
    gbpStatus: 'UNCLAIMED',
    mobileResponsive: false,
    loadSpeedSeconds: 3.9,
    sslSecure: true,
    trackingPixelsDetected: false,
    auditScore: 36,
    status: 'CONTACTED',
  },
  {
    id: 'prsp_6',
    code: '#AUD-ABJ-1904',
    businessName: 'Traiteur Événementiel Prestige',
    category: 'Restaurants & Traiteurs',
    address: 'Rue des Jardins, Deux-Plateaux',
    city: 'Abidjan',
    phone: '+225 07 90 80 70 60',
    email: 'prestige@traiteur-abidjan.ci',
    website: 'https://traiteur-prestige.ci',
    gbpStatus: 'CLAIMED',
    mobileResponsive: true,
    loadSpeedSeconds: 2.1,
    sslSecure: true,
    trackingPixelsDetected: false,
    auditScore: 62,
    status: 'CONVERTED',
  },
];

function ProspectingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState<'AUDIT_BOARD' | 'CAMPAIGN_34' | 'INSPECTION'>(
    'AUDIT_BOARD',
  );
  const [prospects, setProspects] = useState<ProspectItem[]>(DEFAULT_SUB_ACCOUNTS_OR_PROSPECTS());

  function DEFAULT_SUB_ACCOUNTS_OR_PROSPECTS() {
    return DEFAULT_PROSPECTS;
  }

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState('ALL');
  const [radiusFilter, setRadiusFilter] = useState('15km');
  const [tabFilter, setTabFilter] = useState<'ALL' | 'CRITICAL' | 'UNCLAIMED' | 'CONVERTED'>('ALL');

  // Modals state
  const [selectedAuditReport, setSelectedAuditReport] = useState<ProspectItem | null>(null);
  const [convertModalProspect, setConvertModalProspect] = useState<ProspectItem | null>(null);
  const [copiedVar, setCopiedVar] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isAuditingZone, setIsAuditingZone] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const copyText = (txt: string) => {
    navigator.clipboard.writeText(txt);
    setCopiedVar(txt);
    setTimeout(() => setCopiedVar(null), 1800);
  };

  const handleAuditZone = () => {
    setIsAuditingZone(true);
    setTimeout(() => {
      setIsAuditingZone(false);
      showToast('Audit géographique actualisé : 148 établissements scannés avec succès.');
    }, 1200);
  };

  // Filtered prospects list
  const filteredProspects = useMemo(() => {
    return prospects.filter((p) => {
      if (tabFilter === 'CRITICAL' && p.auditScore >= 50) return false;
      if (tabFilter === 'UNCLAIMED' && p.gbpStatus !== 'UNCLAIMED') return false;
      if (tabFilter === 'CONVERTED' && p.status !== 'CONVERTED') return false;
      if (sectorFilter !== 'ALL' && p.category !== sectorFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesName = p.businessName.toLowerCase().includes(q);
        const matchesCode = p.code.toLowerCase().includes(q);
        const matchesCity = p.city.toLowerCase().includes(q);
        if (!matchesName && !matchesCode && !matchesCity) return false;
      }
      return true;
    });
  }, [prospects, tabFilter, sectorFilter, searchQuery]);

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-teal-900 border border-teal-500 text-teal-100 px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Prospection &amp; Audits Digitaux Locaux
            </h1>
            <span className="rounded-full bg-teal-50 border border-teal-200/80 px-2.5 py-0.5 text-[10px] font-bold text-teal-800 uppercase tracking-wider">
              Moteur d&apos;Acquisition Agence
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Détectez automatiquement les failles des entreprises locales (fiches Google orphelines,
            mobile défaillant) et convertissez-les en sous-comptes SaaS.
          </p>
        </div>

        {/* Onglets de navigation principaux */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('AUDIT_BOARD')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'AUDIT_BOARD'
                ? 'bg-white text-teal-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Moteur d&apos;Audit &amp; Liste
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('CAMPAIGN_34')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === 'CAMPAIGN_34'
                ? 'bg-white text-teal-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Démarchage Automatisé (34 Cibles)</span>
            <span className="rounded-full bg-emerald-100 text-emerald-800 text-[9px] px-1.5 py-0.2 font-extrabold">
              Actif
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('INSPECTION')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'INSPECTION'
                ? 'bg-white text-teal-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Inspection Variables (#8941)
          </button>
        </div>
      </div>

      {/* SECTION 1 : VUE MOTEUR D'AUDIT DE ZONE & TABLEAU HAUTE DENSITÉ */}
      {activeTab === 'AUDIT_BOARD' && (
        <div className="space-y-6">
          {/* 4 KPIs de Prospection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Audits Réalisés ce mois
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                  <BarChart3 className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                  148
                </span>
                <span className="text-xs font-semibold text-emerald-600">+24% vs M-1</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Rayon d&apos;exploration : Abidjan &amp; Dakar
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Failles Critiques Détectées
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
                  <AlertTriangle className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                  68%
                </span>
                <span className="text-xs font-semibold text-rose-600">Opportunité Forte</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Sites mobiles lents ou non adaptatifs
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Fiches Google Non Revendiquées
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                  <ShieldAlert className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">34</span>
                <span className="text-xs font-semibold text-amber-600">Sociétés Orphelines</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Cible prioritaire pour démarchage 1-clic
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Taux de Conversion en Lead
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                  31.2%
                </span>
                <span className="text-xs font-semibold text-emerald-600">Obj : 35%</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">18 sous-comptes SaaS signés ce mois</p>
            </div>
          </div>

          {/* Barre de Recherche Géographique & Rayon */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute start-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher par secteur, nom d’établissement ou quartier (ex: Cliniques Plateau)..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 ps-9 pe-12 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none"
                />
                <kbd className="absolute end-2.5 top-2.5 text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 font-mono">
                  ⌘K
                </kbd>
              </div>

              <div className="flex items-center gap-2">
                {/* Rayon */}
                <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                  <MapPin className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                  <span className="text-[11px] font-semibold text-slate-500">Rayon :</span>
                  <select
                    value={radiusFilter}
                    onChange={(e) => setRadiusFilter(e.target.value)}
                    className="bg-transparent font-bold text-slate-800 focus:outline-none text-xs cursor-pointer"
                  >
                    <option value="5km">5 km</option>
                    <option value="15km">15 km</option>
                    <option value="25km">25 km</option>
                    <option value="50km">50 km</option>
                  </select>
                </div>

                {/* Bouton Lancer l'Audit de Zone */}
                <button
                  type="button"
                  onClick={handleAuditZone}
                  disabled={isAuditingZone}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition disabled:opacity-50"
                >
                  {isAuditingZone ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>Scanner la Zone</span>
                </button>
              </div>
            </div>

            {/* Boutons de Filtre Rapide par Niche */}
            <div className="flex items-center gap-2 flex-wrap pt-1 text-xs">
              <span className="text-[11px] font-bold text-slate-400">Recherches rapides :</span>
              {[
                { label: 'Tous les secteurs', val: 'ALL' },
                { label: 'Cliniques & Soins', val: 'Cliniques & Soins' },
                { label: 'Garages & Auto', val: 'Automobile & Flottes' },
                { label: 'BTP & Chantiers', val: 'BTP & Construction' },
                { label: 'Juridique & Cabinets', val: 'Juridique & Cabinets' },
              ].map((pill) => (
                <button
                  key={pill.val}
                  type="button"
                  onClick={() => setSectorFilter(pill.val)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                    sectorFilter === pill.val
                      ? 'bg-teal-700 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {/* Onglets secondaires de filtrage de la liste */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setTabFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  tabFilter === 'ALL'
                    ? 'bg-teal-50 text-teal-800 font-bold border border-teal-200'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Tous les prospects ({prospects.length})
              </button>
              <button
                type="button"
                onClick={() => setTabFilter('CRITICAL')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  tabFilter === 'CRITICAL'
                    ? 'bg-rose-50 text-rose-800 font-bold border border-rose-200'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Failles Critiques (Score &lt; 50)
              </button>
              <button
                type="button"
                onClick={() => setTabFilter('UNCLAIMED')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  tabFilter === 'UNCLAIMED'
                    ? 'bg-amber-50 text-amber-800 font-bold border border-amber-200'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Google Business Orphelin (34)
              </button>
              <button
                type="button"
                onClick={() => setTabFilter('CONVERTED')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  tabFilter === 'CONVERTED'
                    ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-200'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Prospects Convertis
              </button>
            </div>

            <span className="text-xs text-slate-400">
              <strong className="text-slate-800">{filteredProspects.length}</strong> cibles trouvées
            </span>
          </div>

          {/* Tableau Haute Densité des Prospects */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Établissement &amp; Adresse</th>
                    <th className="py-3 px-3">Fiche Google (GBP)</th>
                    <th className="py-3 px-3">Site Web &amp; Mobile</th>
                    <th className="py-3 px-3">Sécurité &amp; Vitesse</th>
                    <th className="py-3 px-3">Tracking Pixels</th>
                    <th className="py-3 px-3">Score Global</th>
                    <th className="py-3 px-4 text-end">Actions de Closing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProspects.map((item) => {
                    const isCritical = item.auditScore < 50;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition">
                        {/* Établissement & Adresse */}
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{item.businessName}</div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                            <span className="font-mono text-teal-700">{item.code}</span>
                            <span>•</span>
                            <span>{item.address}</span>
                          </div>
                        </td>

                        {/* Fiche Google Business */}
                        <td className="py-3 px-3">
                          {item.gbpStatus === 'UNCLAIMED' ? (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-200">
                              <ShieldAlert className="h-3 w-3 text-amber-600" />
                              Non Revendiquée
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800 border border-emerald-200">
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                              Revendiquée
                            </span>
                          )}
                        </td>

                        {/* Site Web & Mobile */}
                        <td className="py-3 px-3">
                          {item.mobileResponsive ? (
                            <div className="flex items-center gap-1 text-emerald-700 font-semibold">
                              <Smartphone className="h-3.5 w-3.5" />
                              <span>Responsive</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 text-rose-600 font-semibold">
                              <Smartphone className="h-3.5 w-3.5" />
                              <span>Non Adapté</span>
                            </div>
                          )}
                        </td>

                        {/* Sécurité & Vitesse */}
                        <td className="py-3 px-3">
                          <div className="font-mono text-[11px] text-slate-700">
                            {item.loadSpeedSeconds}s chargement
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {item.sslSecure ? 'SSL Chiffré' : 'Non Sécurisé'}
                          </div>
                        </td>

                        {/* Tracking Pixels */}
                        <td className="py-3 px-3">
                          {item.trackingPixelsDetected ? (
                            <span className="text-[11px] font-semibold text-emerald-700">
                              Meta / GTM Actifs
                            </span>
                          ) : (
                            <span className="text-[11px] font-semibold text-slate-400">
                              Zéro Pixel (Perte 100%)
                            </span>
                          )}
                        </td>

                        {/* Score Global */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-mono font-extrabold text-xs px-2 py-0.5 rounded ${
                                isCritical
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {item.auditScore} / 100
                            </span>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-end">
                          <div className="inline-flex items-center gap-1.5">
                            {/* Bouton Rapport PDF */}
                            <button
                              type="button"
                              onClick={() => setSelectedAuditReport(item)}
                              title="Voir le rapport d’audit marque blanche"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                            >
                              <FileText className="h-3 w-3 text-teal-600" />
                              <span>Rapport PDF</span>
                            </button>

                            {/* Bouton Démarcher WhatsApp */}
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTab('CAMPAIGN_34');
                                showToast(`Simulation de la séquence pour ${item.businessName}`);
                              }}
                              title="Lancer le démarchage WhatsApp"
                              className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2 py-1 text-xs font-bold text-teal-800 hover:bg-teal-100 border border-teal-200 transition"
                            >
                              <MessageSquare className="h-3 w-3" />
                              <span>Démarcher</span>
                            </button>

                            {/* Bouton Convertir en Sous-Compte */}
                            <Link
                              href={`/fr/agency/sub-accounts?convert=${item.code.replace('#', '')}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-teal-700 transition"
                            >
                              <span>Convertir</span>
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2 : VUE CAMPAGNE DE DÉMARCHAGE AUTOMATISÉE (34 CIBLES) */}
      {activeTab === 'CAMPAIGN_34' && (
        <div className="space-y-6 animate-in fade-in">
          {/* 4 KPIs Campagne */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Cibles Qualifiées
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">34</span>
                <span className="text-xs font-semibold text-teal-700">100% Orphelines</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Fiches Google Business non revendiquées
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Délivrabilité Estimée
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                  98.4%
                </span>
                <span className="text-xs font-semibold text-emerald-600">Cloud API Vérifiée</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Numéros mobiles WhatsApp contrôlés</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Taux de Réponse Projeté
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                  ~38%
                </span>
                <span className="text-xs font-semibold text-teal-700">Closing Élevé</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Effet d&apos;urgence sur la faille Google
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Potentiel MRR Projeté
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-teal-700 tabular-nums">
                  4 080 000 XOF/an
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Sur base de conversion à 120 000 XOF/m
              </p>
            </div>
          </div>

          {/* Séquence Multicanale Conditionnelle & Simulation Smartphone */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Colonne Gauche (2 cols) : Séquence en 3 Étapes & Cadence Anti-Spam */}
            <div className="lg:col-span-2 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Zap className="h-4 w-4 text-teal-600" />
                  <span>Séquence de Démarchage Intelligente en 3 Étapes</span>
                </h3>

                {/* Étape 1 */}
                <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-600 text-white font-bold text-xs">
                        1
                      </span>
                      <span className="font-bold text-xs text-slate-900">
                        Étape 1 : WhatsApp Business Cloud API (Instantané)
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                      Ouverture 94%
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Envoi d’un message vidéo ultra-personnalisé montrant leur fiche Google orpheline
                    avec le message :{' '}
                    <em>
                      « Bonjour {'{{contact.name}}'}, votre fiche Google pour{' '}
                      {'{{contact.business_name}}'} n&apos;est pas sécurisée... »
                    </em>
                    .
                  </p>
                </div>

                {/* Étape 2 */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-600 text-white font-bold text-xs">
                        2
                      </span>
                      <span className="font-bold text-xs text-slate-900">
                        Étape 2 : Secours Email SMTP J+1 (Si WhatsApp non lu sous 24h)
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">Délai : +24h</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Envoi automatique du rapport d&apos;audit PDF complet scellé en pièce jointe
                    avec objet d&apos;alerte :{' '}
                    <em>
                      « [Urgent] Diagnostic de visibilité locale de {'{{contact.business_name}}'} »
                    </em>
                    .
                  </p>
                </div>

                {/* Étape 3 */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-600 text-white font-bold text-xs">
                        3
                      </span>
                      <span className="font-bold text-xs text-slate-900">
                        Étape 3 : Relance WhatsApp &amp; Appel de Closing J+3
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">Délai : +72h</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Proposition d&apos;un appel de 15 minutes avec l&apos;équipe de votre agence ou
                    envoi d&apos;un lien d&apos;activation directe du sous-compte déjà configuré.
                  </p>
                </div>

                {/* Cadence Anti-Spam */}
                <div className="rounded-lg bg-slate-100 p-3 flex items-center justify-between text-xs text-slate-700">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-teal-700" />
                    <span>
                      <strong>Cadence Anti-Spam :</strong> 1 message toutes les 60 secondes
                    </span>
                  </div>
                  <span className="font-mono text-slate-500">Quota max : 40 envois / jour</span>
                </div>
              </div>
            </div>

            {/* Colonne Droite (1 col) : Simulation Smartphone WhatsApp */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-white shadow-xl flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold text-slate-300">Aperçu WhatsApp Direct</span>
                  <span className="text-[10px] font-mono text-emerald-400">En direct</span>
                </div>

                {/* Écran Smartphone Mockup */}
                <div className="rounded-xl bg-[#0B141A] p-3 text-slate-200 space-y-2 border border-slate-800 font-sans">
                  <div className="bg-[#1F2C34] p-2.5 rounded-lg text-xs space-y-1">
                    <div className="font-bold text-teal-400 text-[11px]">Syncrolum Agence Démo</div>
                    <p className="text-[11px] leading-relaxed">
                      Bonjour Dr. Kouassi, nous avons audité la fiche Google de la{' '}
                      <strong>Clinique Médicale Abidjan Nord</strong>. Votre fiche n&apos;est
                      actuellement pas revendiquée, ce qui vous fait perdre environ 40% de patients
                      au profit d&apos;autres cliniques à Cocody.
                    </p>
                    <div className="p-2 bg-[#121B22] rounded border border-slate-700/60 mt-1 flex items-center gap-2">
                      <FileText className="h-4 w-4 text-teal-400" />
                      <div className="text-[10px] truncate">Rapport-Audit-Clinique-Abidjan.pdf</div>
                    </div>
                    <div className="text-[9px] text-end text-slate-400 mt-1">10:42 ✓✓</div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() =>
                    showToast('Campagne lancée pour les 34 cibles avec respect des quotas.')
                  }
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition shadow-md"
                >
                  <Send className="h-4 w-4" />
                  <span>Lancer la Campagne (34 Cibles)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3 : INSPECTION VARIABLES (#PRSP-ABJ-8941) */}
      {activeTab === 'INSPECTION' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Inspection &amp; Mappage des Variables d&apos;Audit : Garage Mécanique Express Pro
                </h3>
                <span className="font-mono text-xs font-bold bg-teal-50 text-teal-800 px-2 py-0.5 rounded border border-teal-200">
                  #PRSP-ABJ-8941
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Vérifiez la concordance des variables dynamiques avant injection dans vos modèles
                WhatsApp et vos sous-comptes.
              </p>
            </div>

            <Link
              href="/fr/agency/sub-accounts?convert=PRSP-ABJ-8941"
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition"
            >
              <span>Convertir ce Prospect en Sous-Compte</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Grille des Variables Mappées */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Données d’Identification Prospect
              </h4>
              <div className="space-y-2 text-xs">
                {[
                  { tag: '{{contact.business_name}}', val: 'Garage Mécanique Express Pro' },
                  { tag: '{{contact.manager_name}}', val: 'Moussa Konan' },
                  { tag: '{{contact.phone}}', val: '+225 05 12 34 56 78' },
                  { tag: '{{contact.city_zone}}', val: 'Koumassi, Abidjan (CI)' },
                ].map((row) => (
                  <div
                    key={row.tag}
                    className="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-100"
                  >
                    <span className="font-mono text-[11px] text-teal-800 font-bold">{row.tag}</span>
                    <span className="font-semibold text-slate-800">{row.val}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Variables Techniques &amp; Faille Détectée
              </h4>
              <div className="space-y-2 text-xs">
                {[
                  { tag: '{{audit.score}}', val: '42 / 100' },
                  { tag: '{{audit.missing_gbp}}', val: 'OUI (Orpheline non revendiquée)' },
                  { tag: '{{audit.mobile_speed}}', val: '5.1s (Critique)' },
                  { tag: '{{audit.recommended_snapshot}}', val: 'Métiers & Services Auto' },
                ].map((row) => (
                  <div
                    key={row.tag}
                    className="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-100"
                  >
                    <span className="font-mono text-[11px] text-teal-800 font-bold">{row.tag}</span>
                    <span className="font-semibold text-slate-800">{row.val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODALE DE RAPPORT D'AUDIT PDF MARQUE BLANCHE */}
      {selectedAuditReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Rapport d&apos;Audit Digital Marque Blanche : {selectedAuditReport.businessName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAuditReport(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* Synthèse globale */}
              <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
                    Score Global de Performance
                  </span>
                  <div className="text-2xl font-extrabold font-mono text-slate-900 mt-0.5">
                    {selectedAuditReport.auditScore} / 100
                  </div>
                </div>
                <div className="text-end text-xs text-slate-500">
                  <div>
                    Date de l&apos;audit : <strong>Novembre 2026</strong>
                  </div>
                  <div>
                    Certifié par <strong>Syncrolum™ V1</strong>
                  </div>
                </div>
              </div>

              {/* 4 Piliers de l'Audit */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Diagnostic des 4 Piliers d&apos;Acquisition
                </h4>

                {/* Pilier 1 */}
                <div className="rounded-lg border border-slate-200 p-3 space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-800">
                    <span>1. Visibilité Locale &amp; Google Business Profile</span>
                    <span
                      className={
                        selectedAuditReport.gbpStatus === 'UNCLAIMED'
                          ? 'text-rose-600'
                          : 'text-emerald-600'
                      }
                    >
                      {selectedAuditReport.gbpStatus === 'UNCLAIMED'
                        ? 'Non revendiquée (0/25)'
                        : 'Revendiquée (25/25)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {selectedAuditReport.gbpStatus === 'UNCLAIMED'
                      ? 'Votre fiche risque d’être modifiée ou détournée par des concurrents.'
                      : 'Fiche sécurisée et avis clients gérés.'}
                  </p>
                </div>

                {/* Pilier 2 */}
                <div className="rounded-lg border border-slate-200 p-3 space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-800">
                    <span>2. Expérience Mobile &amp; Rapidité</span>
                    <span
                      className={
                        selectedAuditReport.mobileResponsive ? 'text-emerald-600' : 'text-rose-600'
                      }
                    >
                      {selectedAuditReport.mobileResponsive
                        ? 'Adapté (25/25)'
                        : 'Lenteur détectée (10/25)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Temps de chargement mesuré : {selectedAuditReport.loadSpeedSeconds} secondes.
                  </p>
                </div>

                {/* Pilier 3 */}
                <div className="rounded-lg border border-slate-200 p-3 space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-800">
                    <span>3. Sécurité SSL &amp; Chiffrement</span>
                    <span
                      className={
                        selectedAuditReport.sslSecure ? 'text-emerald-600' : 'text-rose-600'
                      }
                    >
                      {selectedAuditReport.sslSecure
                        ? 'Certifié HTTPS (25/25)'
                        : 'Alerte sécurité (0/25)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {selectedAuditReport.sslSecure
                      ? 'Certificat TLS/SSL valide.'
                      : 'Absence de certificat de sécurité.'}
                  </p>
                </div>

                {/* Pilier 4 */}
                <div className="rounded-lg border border-slate-200 p-3 space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-800">
                    <span>4. Acquisition Omnicanale &amp; Tunnels</span>
                    <span className="text-slate-500">Relances SMS &amp; VoIP</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Aucune automatisation de confirmation de RDV par WhatsApp Cloud API détectée.
                  </p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedAuditReport(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Fermer
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => showToast('Téléchargement du rapport PDF d’audit scellé initié.')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Télécharger le PDF</span>
                </button>

                <Link
                  href={`/fr/agency/sub-accounts?convert=${selectedAuditReport.code.replace('#', '')}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 px-4 py-2 text-xs font-bold text-white transition shadow-sm"
                >
                  <span>Convertir en Sous-Compte</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AgencyProspectingPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 max-w-7xl mx-auto flex flex-col items-center justify-center py-16 text-slate-400">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600 mb-2" />
          <p className="text-xs">Chargement du moteur d&apos;acquisition...</p>
        </div>
      }
    >
      <ProspectingContent />
    </Suspense>
  );
}
