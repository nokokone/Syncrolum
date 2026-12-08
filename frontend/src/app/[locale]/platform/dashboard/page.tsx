/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import {
  Building2,
  Users2,
  DollarSign,
  Power,
  Shield,
  Database,
  Activity,
  Zap,
  Sparkles,
  PlugZap,
  PhoneCall,
  CreditCard,
  Gauge,
  Headphones,
  TrendingUp,
  Layers,
  GitBranch,
  History,
  AlertTriangle,
  Sliders,
  KeyRound,
  ArrowUpRight,
  ArrowRight,
  Server,
  Cpu,
  HardDrive,
  Radio,
  CheckCircle2,
} from 'lucide-react';

export default function PlatformDashboardPage() {
  const [clusterStatus] = useState({
    cpuUsage: 28,
    memoryUsage: 44,
    activeTenants: 142,
    totalUsers: 8490,
    mrr: '€184,500',
    globalHealth: '100% Opérationnel',
    activeIncidents: 0,
  });

  const domainCategories = [
    {
      title: 'Tenants Management (360°)',
      count: '142 actifs',
      href: '/platform/tenants',
      icon: Building2,
      desc: 'Gestion multi-tenant, quotas & provisioning',
    },
    {
      title: 'Global Identity & Users',
      count: '8,490 comptes',
      href: '/platform/users',
      icon: Users2,
      desc: 'Annuaire SSO centralisé & sessions actives',
    },
    {
      title: 'Plans & SaaS Management',
      count: '4 offres',
      href: '/platform/plans',
      icon: DollarSign,
      desc: 'Paliers Starter, Growth, Scale & Entreprise',
    },
    {
      title: 'Feature Control & Kill Switch',
      count: '12 flags',
      href: '/platform/features',
      icon: Power,
      desc: 'Bascule de fonctionnalités & arrêts d’urgence',
      urgent: true,
    },
    {
      title: 'Security & Governance',
      count: 'Certifié ISO/SOC2',
      href: '/platform/security',
      icon: Shield,
      desc: 'WAF, rate limiting & politiques de chiffrement',
    },
    {
      title: 'Infrastructure & Database',
      count: '8 instances PG',
      href: '/platform/infrastructure',
      icon: Database,
      desc: 'PostgreSQL Neon, Redis cache & clusters',
    },
    {
      title: 'System Health & Monitoring',
      count: 'Latency 18ms',
      href: '/platform/monitoring',
      icon: Activity,
      desc: 'Métriques APM, traces OpenTelemetry',
    },
    {
      title: 'Automation Control Center',
      count: '3.4M exec/j',
      href: '/platform/automations',
      icon: Zap,
      desc: 'Moteurs de déclencheurs, webhooks & queues',
    },
    {
      title: 'AI Governance & Cost',
      count: '$12,410 / mois',
      href: '/platform/ai-governance',
      icon: Sparkles,
      desc: 'Consommation tokens Gemini/Claude & LLM routing',
    },
    {
      title: 'Integrations & API Control',
      count: '24 providers',
      href: '/platform/integrations',
      icon: PlugZap,
      desc: 'Stripe, Wave, Resend, Twilio, WhatsApp Cloud',
    },
    {
      title: 'Communication Infrastructure',
      count: '99.98% delivery',
      href: '/platform/communication',
      icon: PhoneCall,
      desc: 'Relais SMTP partagés, SIP trunks & WhatsApp',
    },
    {
      title: 'Finance & Revenue Center',
      count: '€184,500 MRR',
      href: '/platform/revenue',
      icon: CreditCard,
      desc: 'Facturation Stripe Billing, churn & recouvrement',
    },
    {
      title: 'Usage & Metering Center',
      count: '48.2TB transférés',
      href: '/platform/metering',
      icon: Gauge,
      desc: 'Comptabilisation stockage, emails, voix & SMS',
    },
    {
      title: 'Support & Customer Success',
      count: '3 tickets ouverts',
      href: '/platform/support',
      icon: Headphones,
      desc: 'Desk support centralisé & satisfaction client',
    },
    {
      title: 'Platform Growth & Analytics',
      count: '+14% MoM',
      href: '/platform/growth',
      icon: TrendingUp,
      desc: 'Acquisition locataires, cohortes & conversion',
    },
    {
      title: 'White Label & Branding',
      count: '38 domaines custom',
      href: '/platform/white-label',
      icon: Layers,
      desc: 'Gestion des certificats SSL & portails agences',
    },
    {
      title: 'Developer & Release Center',
      count: 'v1.0-release',
      href: '/platform/releases',
      icon: GitBranch,
      desc: 'Déploiements canary, migrations & versions',
    },
    {
      title: 'Audit & Activity Logs',
      count: '100% conservé',
      href: '/platform/audit',
      icon: History,
      desc: 'Traces forensiques immuables signées SHA-256',
    },
    {
      title: 'Incident & Alert Center',
      count: '0 incident critique',
      href: '/platform/incidents',
      icon: AlertTriangle,
      desc: 'Astreintes PagerDuty, post-mortems & statut',
    },
    {
      title: 'Global Configuration',
      count: '74 variables',
      href: '/platform/config',
      icon: Sliders,
      desc: 'Paramètres plateforme, fuseaux & devises',
    },
    {
      title: 'Owner Vault & Root Security',
      count: 'HSM Enclave',
      href: '/platform/owner-vault',
      icon: KeyRound,
      desc: 'Coffre-fort ultra-sécurisé & rotation clés maîtres',
      isVault: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-white">
              Command Center Global · Syncrolum™ V1
            </h1>
            <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400 border border-emerald-500/30">
              Root Authority
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Supervision centrale, 22 domaines de contrôle, isolation multi-tenant et intégrité de la
            plateforme.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/platform/features"
            className="inline-flex items-center gap-2 rounded-lg bg-red-600/90 hover:bg-red-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition"
          >
            <Power className="h-3.5 w-3.5" />
            <span>Kill Switch d'Urgence</span>
          </Link>
          <Link
            href="/platform/owner-vault"
            className="inline-flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-400 hover:bg-amber-500/20 transition"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Owner Vault</span>
          </Link>
        </div>
      </div>

      {/* 2. Cluster Telemetry KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-800/40 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Locataires Actifs</span>
            <Building2 className="h-4 w-4 text-teal-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white tabular-nums">
            {clusterStatus.activeTenants}
          </div>
          <div className="mt-1 text-[11px] text-teal-400 flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            100% isolés (Schémas dédiés)
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-800/40 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Charge CPU Cluster</span>
            <Cpu className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white tabular-nums">
            {clusterStatus.cpuUsage}%
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            Mémoire RAM :{' '}
            <span className="text-white font-semibold">{clusterStatus.memoryUsage}%</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-800/40 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>MRR Global</span>
            <DollarSign className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white tabular-nums">{clusterStatus.mrr}</div>
          <div className="mt-1 text-[11px] text-emerald-400">+18.4% ce mois (Stripe + Wave)</div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-800/40 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Statut Sécurité Root</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-xl font-bold text-emerald-400">
            {clusterStatus.globalHealth}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            Zéro brèche · Clés HSM synchronisées
          </div>
        </div>
      </div>

      {/* 3. Grid of the 22 Platform Domains */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
            Matrice des 22 Domaines de Gouvernance Super Admin
          </h2>
          <span className="text-xs text-slate-500 font-mono">Module 33 Stitch</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {domainCategories.map((dom) => {
            const Icon = dom.icon;
            return (
              <Link
                key={dom.title}
                href={dom.href}
                className={`group flex items-start justify-between rounded-xl p-4 transition border ${
                  dom.urgent
                    ? 'border-red-900/60 bg-red-950/20 hover:bg-red-950/30'
                    : dom.isVault
                      ? 'border-amber-900/60 bg-amber-950/20 hover:bg-amber-950/30'
                      : 'border-slate-800 bg-slate-800/30 hover:bg-slate-800/60 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      dom.urgent
                        ? 'bg-red-500/20 text-red-400'
                        : dom.isVault
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-teal-500/10 text-teal-400'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-white group-hover:text-teal-300 transition">
                      {dom.title}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{dom.desc}</p>
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-mono text-slate-300">
                      {dom.count}
                    </div>
                  </div>
                </div>

                <ArrowUpRight className="h-4 w-4 text-slate-600 group-hover:text-teal-400 transition" />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
