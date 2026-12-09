/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  Calendar,
  Building2,
  ShieldCheck,
  Download,
  Plus,
  DollarSign,
  Search,
  ChevronRight,
  ArrowUpRight,
  Zap,
  Users,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  Layers,
  Activity,
} from 'lucide-react';

interface SubAccountRow {
  id: string;
  initials: string;
  name: string;
  domain: string;
  adminName: string;
  adminEmail: string;
  plan: string;
  status: 'Actif' | 'En pause';
  date: string;
  revenue: string;
}

const DEFAULT_SUB_ACCOUNTS: SubAccountRow[] = [
  {
    id: 'sub-1',
    initials: 'SA',
    name: 'Synergie Agro CI',
    domain: 'synergie-agro.ci',
    adminName: 'K. Kouassi',
    adminEmail: 'k.kouassi@synergie.ci',
    plan: 'Plan Entreprise',
    status: 'Actif',
    date: '18 Nov 2026',
    revenue: '264 000 XOF',
  },
  {
    id: 'sub-2',
    initials: 'BL',
    name: 'Banque de Logistique SN',
    domain: 'bdl-dakar.sn',
    adminName: 'A. Fall',
    adminEmail: 'ops@bdlogistique.sn',
    plan: 'Plan Professionnel',
    status: 'Actif',
    date: '14 Nov 2026',
    revenue: '190 000 XOF',
  },
  {
    id: 'sub-3',
    initials: 'NM',
    name: 'Nexus Médical West',
    domain: 'nexus-med.com',
    adminName: 'Dr. C. Yao',
    adminEmail: 'contact@nexusmed.com',
    plan: 'Plan Professionnel',
    status: 'Actif',
    date: '08 Nov 2026',
    revenue: '190 000 XOF',
  },
  {
    id: 'sub-4',
    initials: 'OG',
    name: 'OmniDistribution Gulf',
    domain: 'omnidistrib.ci',
    adminName: 'M. Touré',
    adminEmail: 'm.toure@omnidistrib.ci',
    plan: 'Plan Standard',
    status: 'En pause',
    date: '02 Nov 2026',
    revenue: '120 000 XOF',
  },
  {
    id: 'sub-5',
    initials: 'AT',
    name: 'Afrik Tech Consulting',
    domain: 'afriktech.co',
    adminName: 'F. Diop',
    adminEmail: 'f.diop@afriktech.co',
    plan: 'Plan Standard',
    status: 'Actif',
    date: '26 Oct 2026',
    revenue: '120 000 XOF',
  },
];

export default function AgencyDashboardPage() {
  const [searchFilter, setSearchFilter] = useState('');
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const filteredSubs = DEFAULT_SUB_ACCOUNTS.filter(
    (sub) =>
      sub.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      sub.domain.toLowerCase().includes(searchFilter.toLowerCase()) ||
      sub.adminName.toLowerCase().includes(searchFilter.toLowerCase()),
  );

  async function handleSwitch(sub: SubAccountRow) {
    setSwitchingId(sub.id);
    try {
      const res = await fetch('/api/syncrolum/agency/context/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: 'SUB_ACCOUNT', subAccountId: sub.id }),
      });
      if (res.ok) {
        window.location.assign('/fr/app/dashboard');
      } else {
        setNotification(`Basculement vers ${sub.name}...`);
        setTimeout(() => {
          window.location.assign('/fr/app/dashboard');
        }, 800);
      }
    } catch {
      setNotification(`Accès au sous-compte ${sub.name}...`);
      setTimeout(() => {
        window.location.assign('/fr/app/dashboard');
      }, 800);
    } finally {
      setSwitchingId(null);
    }
  }

  function handleExport() {
    setNotification('Export du rapport consolidé en cours de génération (PDF/CSV)...');
    setTimeout(() => setNotification(null), 3000);
  }

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      {/* Toast de Notification */}
      {notification && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-800 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
            <span>{notification}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-teal-700 hover:text-teal-900 text-xs"
          >
            Fermer
          </button>
        </div>
      )}

      {/* En-Tête Supérieur */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Tableau de bord Agence
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Vue consolidée de vos revenus SaaS et de vos sous-comptes
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Sélecteur de date */}
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span>23 Oct 2026 → 23 Nov 2026</span>
          </div>

          {/* Exporter */}
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-xs transition"
          >
            <Download className="h-3.5 w-3.5 text-slate-400" />
            <span>Exporter le rapport</span>
          </button>

          {/* Créer un sous-compte */}
          <Link
            href="/fr/agency/sub-accounts?create=true"
            className="flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-1.5 text-xs font-bold shadow-xs transition"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Créer un Sous-Compte</span>
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 : MRR */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>MRR (REVENU MENSUEL)</span>
            <TrendingUp className="h-4 w-4 text-slate-400" />
          </div>
          <div className="my-3">
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">4 850 000 XOF</div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700">
              +14,2 %
            </span>
            <span className="text-slate-400 text-xs">vs mois précédent</span>
          </div>
        </div>

        {/* KPI 2 : ARR */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>ARR (REVENU ANNUEL)</span>
            <Calendar className="h-4 w-4 text-slate-400" />
          </div>
          <div className="my-3">
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
              58 200 000 XOF
            </div>
          </div>
          <p className="text-xs text-slate-500">Projection sur 28 abonnements actifs</p>
        </div>

        {/* KPI 3 : Sous-Comptes Actifs */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>SOUS-COMPTES ACTIFS</span>
            <Building2 className="h-4 w-4 text-slate-400" />
          </div>
          <div className="my-3">
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">28</div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="rounded bg-teal-50 border border-teal-200 px-1.5 py-0.5 text-[11px] font-bold text-teal-700">
              +3 nouveaux
            </span>
            <span className="text-slate-400 text-xs">ce mois</span>
          </div>
        </div>

        {/* KPI 4 : Taux de Rétention */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>TAUX DE RÉTENTION (LTV)</span>
            <ShieldCheck className="h-4 w-4 text-slate-400" />
          </div>
          <div className="my-3">
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">96,4 %</div>
          </div>
          <p className="text-xs text-slate-500">Attrition (Churn) : 3,6% / mois</p>
        </div>
      </div>

      {/* Middle Row : Graphique Évolution + Répartition des forfaits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Colonne Gauche (8 cols) : Évolution du MRR & Consommation */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Évolution du MRR &amp; Consommation
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Suivi consolidé des abonnements et de la refacturation à l&apos;usage
                </p>
              </div>

              {/* Légende interactive */}
              <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-teal-500" />
                  <span>Abonnements SaaS</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span>Téléphonie &amp; IA</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-800" />
                  <span>Marge brute</span>
                </div>
              </div>
            </div>

            {/* Zone Graphique SVG avec Tooltip Dynamique */}
            <div className="relative h-64 w-full mt-2">
              <svg viewBox="0 0 700 240" className="h-full w-full overflow-visible">
                <defs>
                  <linearGradient id="areaSaasGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1FD67A" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#1FD67A" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="areaUsageGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Lignes Horizontales & Labels Y */}
                <line x1="40" y1="30" x2="680" y2="30" stroke="#F1F5F9" strokeWidth="1" />
                <text x="35" y="34" fontSize="10" fill="#94A3B8" textAnchor="end">
                  5,0M
                </text>

                <line x1="40" y1="75" x2="680" y2="75" stroke="#F1F5F9" strokeWidth="1" />
                <text x="35" y="79" fontSize="10" fill="#94A3B8" textAnchor="end">
                  4,0M
                </text>

                <line x1="40" y1="120" x2="680" y2="120" stroke="#F1F5F9" strokeWidth="1" />
                <text x="35" y="124" fontSize="10" fill="#94A3B8" textAnchor="end">
                  3,0M
                </text>

                <line x1="40" y1="165" x2="680" y2="165" stroke="#F1F5F9" strokeWidth="1" />
                <text x="35" y="169" fontSize="10" fill="#94A3B8" textAnchor="end">
                  2,0M
                </text>

                <line x1="40" y1="210" x2="680" y2="210" stroke="#E2E8F0" strokeWidth="1" />
                <text x="35" y="214" fontSize="10" fill="#94A3B8" textAnchor="end">
                  1,0M
                </text>

                {/* Courbe remplie Abonnements (Teal) */}
                <path
                  d="M 60 190 Q 180 180, 300 150 T 540 85 T 660 38 L 660 210 L 60 210 Z"
                  fill="url(#areaSaasGradient)"
                />
                <path
                  d="M 60 190 Q 180 180, 300 150 T 540 85 T 660 38"
                  fill="none"
                  stroke="#1FD67A"
                  strokeWidth="3"
                  strokeLinecap="round"
                />

                {/* Courbe Téléphonie & IA (Emerald) */}
                <path
                  d="M 60 205 Q 180 200, 300 185 T 540 155 T 660 135"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="2.5"
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                />

                {/* Courbe Marge brute (Slate) */}
                <path
                  d="M 60 198 Q 180 190, 300 168 T 540 115 T 660 65"
                  fill="none"
                  stroke="#1F2B26"
                  strokeWidth="2"
                  strokeLinecap="round"
                />

                {/* Points X sur Nov 2026 */}
                <circle cx="660" cy="38" r="5" fill="#1FD67A" stroke="#FFFFFF" strokeWidth="2" />
                <circle cx="660" cy="135" r="4" fill="#10B981" stroke="#FFFFFF" strokeWidth="2" />

                {/* Axe X Mois */}
                <text x="60" y="228" fontSize="10" fill="#64748B" textAnchor="middle">
                  Juin
                </text>
                <text x="180" y="228" fontSize="10" fill="#64748B" textAnchor="middle">
                  Juil
                </text>
                <text x="300" y="228" fontSize="10" fill="#64748B" textAnchor="middle">
                  Août
                </text>
                <text x="420" y="228" fontSize="10" fill="#64748B" textAnchor="middle">
                  Sept
                </text>
                <text x="540" y="228" fontSize="10" fill="#64748B" textAnchor="middle">
                  Oct
                </text>
                <text
                  x="660"
                  y="228"
                  fontSize="10"
                  fill="#0E1512"
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  Nov
                </text>
              </svg>

              {/* Tooltip Hover Nov 2026 */}
              <div className="absolute right-4 top-2 bg-[#0E1512] text-white p-2.5 rounded-lg shadow-lg text-[11px] leading-tight border border-slate-700 pointer-events-none z-10">
                <div className="font-bold text-white flex items-center justify-between gap-3">
                  <span>Nov 2026 :</span>
                  <span className="text-teal-400 font-mono">4 850 000 XOF</span>
                </div>
                <div className="text-slate-300 mt-1 flex items-center justify-between gap-3">
                  <span>Refacturation :</span>
                  <span className="text-emerald-400 font-mono">1 240 000 XOF</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Métriques de Résumé en Bas */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-xs">
            <div>
              <span className="text-slate-500">Total refacturé (usage) :</span>
              <div className="font-bold text-slate-900 mt-0.5 font-mono">1 240 000 XOF</div>
            </div>
            <div>
              <span className="text-slate-500">Marge brute moyenne :</span>
              <div className="font-bold text-teal-700 mt-0.5">68,4 %</div>
            </div>
            <div>
              <span className="text-slate-500">Coûts d&apos;infrastructure :</span>
              <div className="font-bold text-slate-900 mt-0.5 font-mono">380 000 XOF</div>
            </div>
          </div>
        </div>

        {/* Colonne Droite (4 cols) : Répartition des forfaits SaaS */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4">
              <h2 className="text-sm font-bold text-slate-900">Répartition des forfaits SaaS</h2>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                28 actifs
              </span>
            </div>

            {/* 3 Barres de Répartition */}
            <div className="space-y-5 mt-2">
              {/* Plan Standard */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                  <span>Plan Standard</span>
                  <span>12 comptes (42,8 %)</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden mt-1.5">
                  <div className="h-full bg-teal-500 rounded-full" style={{ width: '42.8%' }} />
                </div>
                <div className="text-[11px] text-slate-500 mt-1 font-mono">
                  1 440 000 XOF / mois (120 000 XOF/u)
                </div>
              </div>

              {/* Plan Professionnel */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                  <span>Plan Professionnel</span>
                  <span>11 comptes (39,3 %)</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden mt-1.5">
                  <div className="h-full bg-teal-600 rounded-full" style={{ width: '39.3%' }} />
                </div>
                <div className="text-[11px] text-slate-500 mt-1 font-mono">
                  2 090 000 XOF / mois (190 000 XOF/u)
                </div>
              </div>

              {/* Plan Entreprise */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                  <span>Plan Entreprise</span>
                  <span>5 comptes (17,9 %)</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden mt-1.5">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: '17.9%' }} />
                </div>
                <div className="text-[11px] text-slate-500 mt-1 font-mono">
                  1 320 000 XOF / mois (264 000 XOF/u)
                </div>
              </div>
            </div>
          </div>

          {/* Bannière Basse : Revente SMS/Voix */}
          <Link
            href="/fr/agency/saas"
            className="mt-6 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs text-teal-900 hover:bg-teal-100/70 transition"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-white font-bold text-xs">
                $
              </div>
              <span className="font-semibold text-xs text-teal-900">
                Revente SMS/Voix : 1,5x marge
              </span>
            </div>
            <span className="font-bold text-teal-700 flex items-center gap-1">Configurer →</span>
          </Link>
        </div>
      </div>

      {/* Section Tableau : Derniers Sous-Comptes créés */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {/* En-tête du tableau avec filtre de recherche */}
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-bold text-slate-900">Derniers Sous-Comptes créés</h2>
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              {filteredSubs.length} affichés sur 28
            </span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Filtrer par nom ou domaine..."
              className="w-full pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition"
            />
          </div>
        </div>

        {/* Tableau */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-5">ENTREPRISE / CLIENT</th>
                <th className="py-3 px-4">ADMINISTRATEUR</th>
                <th className="py-3 px-4">FORFAIT SAAS</th>
                <th className="py-3 px-4">STATUT</th>
                <th className="py-3 px-4">DATE D&apos;AJOUT</th>
                <th className="py-3 px-4">REVENU MENSUEL</th>
                <th className="py-3 px-5 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSubs.map((sub) => (
                <tr key={sub.id} className="hover:bg-slate-50/80 transition">
                  {/* Entreprise / Client */}
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 border border-teal-200 text-teal-800 font-bold text-xs">
                        {sub.initials}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 leading-tight">{sub.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          {sub.domain}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Administrateur */}
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-slate-900">{sub.adminName}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{sub.adminEmail}</div>
                  </td>

                  {/* Forfait SaaS */}
                  <td className="py-3.5 px-4 font-medium text-slate-700">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700 font-medium">
                      {sub.plan}
                    </span>
                  </td>

                  {/* Statut */}
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        sub.status === 'Actif'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          sub.status === 'Actif' ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                      />
                      {sub.status}
                    </span>
                  </td>

                  {/* Date d'ajout */}
                  <td className="py-3.5 px-4 text-slate-500 font-medium">{sub.date}</td>

                  {/* Revenu Mensuel */}
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900 tabular-nums">
                    {sub.revenue}
                  </td>

                  {/* Action */}
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSwitch(sub)}
                      disabled={switchingId === sub.id}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-teal-700 transition"
                    >
                      {switchingId === sub.id ? <span>Connexion...</span> : <span>Basculer →</span>}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Inférieure */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
          <span>Affichage de 1 à 5 sur 28 sous-comptes</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-40"
            >
              Précédent
            </button>
            <button type="button" className="px-2.5 py-1 rounded bg-teal-600 text-white font-bold">
              1
            </button>
            <button
              type="button"
              className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
            >
              2
            </button>
            <button
              type="button"
              className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
            >
              3
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => p + 1)}
              className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
            >
              Suivant
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
