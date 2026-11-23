'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  DollarSign,
  TrendingUp,
  Users,
  UserPlus,
  CreditCard,
  Building2,
  Layers,
  Zap,
  Target,
  ArrowUpRight,
  ShieldAlert,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';

export default function AgencyDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await fetch('/api/syncrolum/agency/dashboard');
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error('Failed to load dashboard data', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  const formatCurrency = (cents: number) => {
    return (cents || 0).toLocaleString('fr-FR') + ' FCFA';
  };

  const hasPaymentConnected = data?.stripeConnected || data?.saspayConnected;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Page Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Tableau de Bord Agence
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Performance globale de votre portefeuille clients, MRR et croissance SaaS.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/fr/agency/sub-accounts?create=true"
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 transition"
          >
            <Building2 className="h-4 w-4" />
            + Créer un Sous-Compte
          </Link>
          <Link
            href="/fr/agency/saas"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <Zap className="h-4 w-4 text-teal-600" />
            Plans SaaS
          </Link>
        </div>
      </div>

      {/* Payment Activation Banner if not connected */}
      {!hasPaymentConnected && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-teal-200 bg-teal-50/60 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-600 text-white">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-teal-900">
                Activez vos passerelles de paiement pour automatiser la facturation
              </h3>
              <p className="text-xs text-teal-700 mt-0.5">
                Connectez Stripe pour les cartes internationales et SasPay pour le Mobile Money (Wave, Orange Money, MTN, Moov).
              </p>
            </div>
          </div>
          <Link
            href="/fr/agency/settings"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition"
          >
            Connecter un processeur
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Revenu Mois Dernier</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl font-bold text-slate-900">
              {formatCurrency(data?.revenueLastMonthCents || 0)}
            </div>
            <p className="text-[11px] text-emerald-600 font-medium flex items-center gap-1 mt-1">
              <TrendingUp className="h-3 w-3" /> +12 % vs mois précédent
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">MRR (Revenu Récurrent Mensuel)</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600 border border-teal-200">
              <Zap className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl font-bold text-slate-900">
              {formatCurrency(data?.mrrCents || 0)}
            </div>
            <p className="text-[11px] text-teal-600 font-medium flex items-center gap-1 mt-1">
              <TrendingUp className="h-3 w-3" /> Prévisionnel actif
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Clients Actifs (Sous-Comptes)</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl font-bold text-slate-900">
              {data?.activeCustomers || 0}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Espaces déployés</p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Nouveaux Clients ce Mois</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600 border border-teal-200">
              <UserPlus className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl font-bold text-slate-900">
              +{data?.newCustomersThisMonth || 0}
            </div>
            <p className="text-[11px] text-emerald-600 font-medium mt-1">En accélération</p>
          </div>
        </div>
      </div>

      {/* Main Charts & Breakdown Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Growth 6 Months SVG Chart */}
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Croissance des Sous-Comptes (6 mois)</h2>
              <p className="text-xs text-slate-500 mt-0.5">Évolution du nombre d'espaces clients actifs</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full border border-teal-200">
              <TrendingUp className="h-3.5 w-3.5" /> Croissance continue
            </span>
          </div>

          {/* SVG Area Chart */}
          <div className="h-64 w-full">
            <svg viewBox="0 0 500 200" className="h-full w-full overflow-visible">
              <defs>
                <linearGradient id="growthGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0d9488" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#0d9488" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {/* Grid lines */}
              <line x1="0" y1="40" x2="500" y2="40" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="0" y1="90" x2="500" y2="90" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="0" y1="140" x2="500" y2="140" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="0" y1="190" x2="500" y2="190" stroke="#e2e8f0" strokeWidth="1" />

              {/* Area path */}
              <path
                d="M 20 180 Q 100 160, 180 130 T 340 70 T 480 30 L 480 190 L 20 190 Z"
                fill="url(#growthGradient)"
              />
              {/* Line */}
              <path
                d="M 20 180 Q 100 160, 180 130 T 340 70 T 480 30"
                fill="none"
                stroke="#0d9488"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Month Markers */}
              {(data?.growthLast6Months || [
                { month: 'Juin' },
                { month: 'Juil' },
                { month: 'Août' },
                { month: 'Sept' },
                { month: 'Oct' },
                { month: 'Nov' },
              ]).map((item: any, idx: number) => {
                const x = 20 + idx * 92;
                return (
                  <text
                    key={idx}
                    x={x}
                    y="198"
                    fontSize="10"
                    fill="#64748b"
                    textAnchor="middle"
                  >
                    {item.month}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Revenue Distribution Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Répartition des Revenus</h2>
            <p className="text-xs text-slate-500 mt-0.5">Par catégorie d'offre</p>

            <div className="mt-6 space-y-4">
              {(data?.revenueDistribution || [
                { name: 'Abonnements SaaS', percent: 65, color: '#0d9488' },
                { name: 'Revente WhatsApp & Téléphonie', percent: 20, color: '#10b981' },
                { name: 'Marketplace & IA', percent: 15, color: '#14b8a6' },
              ]).map((cat: any) => (
                <div key={cat.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-700">{cat.name}</span>
                    <span className="font-bold text-slate-900">{cat.percent} %</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${cat.percent}%`,
                        backgroundColor: cat.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Marge brute moyenne estimée</span>
            <span className="font-bold text-teal-700">78 %</span>
          </div>
        </div>
      </div>

      {/* Quick Launchpad Grid */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-slate-900">Raccourcis de Gestion Direction</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/fr/agency/sub-accounts"
            className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 hover:border-teal-400 hover:bg-teal-50/20 transition"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600 border border-teal-200 group-hover:bg-teal-600 group-hover:text-white transition">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">Gérer les Sous-Comptes</h3>
              <p className="text-[11px] text-slate-500">Clients, limites et accès</p>
            </div>
          </Link>

          <Link
            href="/fr/agency/snapshots"
            className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 hover:border-teal-400 hover:bg-teal-50/20 transition"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600 border border-teal-200 group-hover:bg-teal-600 group-hover:text-white transition">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">Bibliothèque Snapshots</h3>
              <p className="text-[11px] text-slate-500">Capture & déploiement</p>
            </div>
          </Link>

          <Link
            href="/fr/agency/reselling"
            className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 hover:border-teal-400 hover:bg-teal-50/20 transition"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200 group-hover:bg-emerald-600 group-hover:text-white transition">
              <DollarSign className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">Tarifs & Reventes</h3>
              <p className="text-[11px] text-slate-500">Marges WhatsApp, SMS & Apps</p>
            </div>
          </Link>

          <Link
            href="/fr/agency/prospecting"
            className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 hover:border-teal-400 hover:bg-teal-50/20 transition"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600 border border-teal-200 group-hover:bg-teal-600 group-hover:text-white transition">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">Prospection & Audits</h3>
              <p className="text-[11px] text-slate-500">Audits web & conversion</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
