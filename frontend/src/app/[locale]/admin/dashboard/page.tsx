/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import { Link } from '@/i18n/navigation';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';
import {
  Shield,
  CheckCircle2,
  AlertCircle,
  Building2,
  Users2,
  Share2,
  Boxes,
  Zap,
  PlugZap,
  PhoneCall,
  Globe,
  CreditCard,
  Gauge,
  Lock,
  ArrowRight,
  TrendingUp,
  Settings,
  Sparkles,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const [setupSteps, setSetupSteps] = useState([
    {
      id: '1',
      title: 'Profil Entreprise & Informations Fiscales',
      done: true,
      link: '/admin/business',
    },
    { id: '2', title: 'Matrice de Permissions RBAC Rôles Clés', done: true, link: '/admin/rbac' },
    {
      id: '3',
      title: 'Plan de Commissions Réseau MLM & Ratios PV/GV',
      done: true,
      link: '/admin/mlm-config',
    },
    {
      id: '4',
      title: 'Configuration Relais SMTP Dédié & SPF/DKIM',
      done: true,
      link: '/admin/communication',
    },
    {
      id: '5',
      title: 'Passerelles de Paiements (Stripe + Wave/Mobile Money)',
      done: true,
      link: '/admin/billing',
    },
    {
      id: '6',
      title: 'Domaine de Marque Blanche & SSL Dédié',
      done: false,
      link: '/admin/branding',
    },
  ]);

  const completedCount = setupSteps.filter((s) => s.done).length;
  const progressPercent = Math.round((completedCount / setupSteps.length) * 100);

  return (
    <div className="space-y-6">
      {/* 1. Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#E3DDD2] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[#0E1512]">
              Espace Admin Locataire · Vue d'Ensemble
            </h1>
            <span className="rounded-full bg-[#1FD67A]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#0B5D35] border border-[#1FD67A]/30">
              Gouvernance Active
            </span>
          </div>
          <p className="mt-1 text-xs text-[#6E7A74]">
            Centre de commandement et d'administration de l'entreprise cliente · Syncrolum™ OS V2
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/superadmin" className={`${BUTTON_CLASSES.primary} px-3.5 py-2 text-xs`}>
            <Shield className="h-3.5 w-3.5" />
            <span>Console Super Admin</span>
          </Link>
          <Link href="/admin/rbac" className={`${BUTTON_CLASSES.secondary} px-3.5 py-2 text-xs`}>
            <span>Rôles RBAC</span>
          </Link>
          <Link
            href="/admin/mlm-config"
            className={`${BUTTON_CLASSES.secondary} px-3.5 py-2 text-xs`}
          >
            <Share2 className="h-3.5 w-3.5 text-[#0B5D35]" />
            <span>Plan Réseau MLM</span>
          </Link>
        </div>
      </div>

      {/* 2. Smart Setup Checklist Card */}
      <div className="rounded-[16px] border border-[#E3DDD2] bg-white p-5 shadow-2xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E3DDD2]/60 pb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0B5D35]">
              Assistant Smart Setup
            </span>
            <h2 className="text-base font-bold text-[#0E1512] mt-0.5">
              Configuration de Gouvernance d'Entreprise ({completedCount}/{setupSteps.length}{' '}
              étapes)
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-32 bg-[#FAF8F4] border border-[#E3DDD2] rounded-full h-2 overflow-hidden">
              <div
                className="bg-[#1FD67A] h-2 rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="text-xs font-bold text-[#0B5D35] tabular-nums">
              {progressPercent}%
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-4">
          {setupSteps.map((step) => (
            <Link
              key={step.id}
              href={step.link}
              className={`flex items-start gap-3 rounded-xl border p-3.5 transition group ${
                step.done
                  ? 'border-emerald-200/60 bg-emerald-50/20 hover:bg-emerald-50/40'
                  : 'border-slate-200 bg-white hover:border-teal-400 hover:shadow-xs'
              }`}
            >
              <div className="mt-0.5 shrink-0">
                {step.done ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-amber-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-900 group-hover:text-teal-700 transition">
                  {step.title}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {step.done ? 'Actif & Conforme' : 'Configuration requise'}
                </p>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-teal-600 transition shrink-0" />
            </Link>
          ))}
        </div>
      </div>

      {/* 3. 4 Core Governance KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Sous-Comptes Flotte</span>
            <Building2 className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">48</div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-emerald-600 font-semibold">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>+6 ce mois-ci (100% isolés)</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Utilisateurs & Équipe</span>
            <Users2 className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">214</div>
          <div className="mt-1 text-[11px] text-slate-500 font-medium">5 rôles RBAC assignés</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Volume Réseau Mensuel</span>
            <Share2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">148 500 PV</div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-emerald-600 font-semibold">
            <span>Commissions : 14.8M XOF</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Passerelles & Sécurité</span>
            <Lock className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">99.98%</div>
          <div className="mt-1 text-[11px] text-slate-500 font-medium">
            Audit logs & eIDAS actifs
          </div>
        </div>
      </div>

      {/* 4. Quick Governance Grid (18 Catégories) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-900">
            Catégories d'Administration & Modules de Gouvernance
          </h2>
          <span className="text-xs text-slate-400">18 catégories opérationnelles</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-4">
          {[
            { label: 'Rôles RBAC', href: '/admin/rbac', icon: Shield, desc: 'Permissions fines' },
            {
              label: 'Réseau MLM',
              href: '/admin/mlm-config',
              icon: Share2,
              desc: '5 niveaux commissions',
            },
            { label: 'Modules', href: '/admin/modules', icon: Boxes, desc: 'Activation & quotas' },
            { label: 'Équipe', href: '/admin/team', icon: Users2, desc: 'Gestion des accès' },
            {
              label: 'Automations',
              href: '/admin/automations',
              icon: Zap,
              desc: 'Workflows maîtres',
            },
            {
              label: 'Intégrations',
              href: '/admin/integrations',
              icon: PlugZap,
              desc: 'Webhooks & clés API',
            },
            {
              label: 'Communication',
              href: '/admin/communication',
              icon: PhoneCall,
              desc: 'Relais SMTP & VoIP',
            },
            {
              label: 'Domaines',
              href: '/admin/branding',
              icon: Globe,
              desc: 'DNS & SSL white-label',
            },
            {
              label: 'Facturation',
              href: '/admin/billing',
              icon: CreditCard,
              desc: 'Stripe & Mobile Money',
            },
            {
              label: 'Consommation',
              href: '/admin/usage',
              icon: Gauge,
              desc: 'Crédits IA & Télécoms',
            },
            {
              label: 'Sécurité',
              href: '/admin/security',
              icon: Lock,
              desc: '2FA, CSRF, Chiffrement',
            },
            {
              label: 'Audit Logs',
              href: '/admin/audit-logs',
              icon: Sparkles,
              desc: 'Traçabilité eIDAS',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-start rounded-xl border border-slate-200 p-3 hover:border-teal-500 hover:bg-teal-50/20 transition group"
              >
                <div className="rounded-lg bg-teal-50 p-2 text-teal-700 group-hover:bg-teal-600 group-hover:text-white transition">
                  <Icon className="h-4 w-4" strokeWidth={1.5} />
                </div>
                <span className="mt-2 text-xs font-bold text-slate-900 group-hover:text-teal-900 transition truncate w-full">
                  {item.label}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5 truncate w-full">
                  {item.desc}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
