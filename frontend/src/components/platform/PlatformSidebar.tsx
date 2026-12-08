/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState } from 'react';
import { Link, usePathname } from '@/i18n/navigation';
import { Logo } from '@/components/ui/Logo';
import {
  LayoutDashboard,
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
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Lock,
} from 'lucide-react';

export function PlatformSidebar({ locale = 'fr' }: { locale?: string }) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const domains = [
    { label: 'Command Center Global', href: '/platform/dashboard', icon: LayoutDashboard },
    { label: 'Tenants Management (360°)', href: '/platform/tenants', icon: Building2 },
    { label: 'Global Identity & Users', href: '/platform/users', icon: Users2 },
    { label: 'Plans & SaaS Management', href: '/platform/plans', icon: DollarSign },
    {
      label: 'Feature Control & Kill Switch',
      href: '/platform/features',
      icon: Power,
      highlight: true,
    },
    { label: 'Security & Governance', href: '/platform/security', icon: Shield },
    { label: 'Infrastructure & Database', href: '/platform/infrastructure', icon: Database },
    { label: 'System Health & Monitoring', href: '/platform/monitoring', icon: Activity },
    { label: 'Automation Control Center', href: '/platform/automations', icon: Zap },
    { label: 'AI Governance & Cost', href: '/platform/ai-governance', icon: Sparkles },
    { label: 'Integrations & API Control', href: '/platform/integrations', icon: PlugZap },
    { label: 'Communication Infrastructure', href: '/platform/communication', icon: PhoneCall },
    { label: 'Finance & Revenue Center', href: '/platform/revenue', icon: CreditCard },
    { label: 'Usage & Metering Center', href: '/platform/metering', icon: Gauge },
    { label: 'Support & Customer Success', href: '/platform/support', icon: Headphones },
    { label: 'Platform Growth & Analytics', href: '/platform/growth', icon: TrendingUp },
    { label: 'White Label & Branding', href: '/platform/white-label', icon: Layers },
    { label: 'Developer & Release Center', href: '/platform/releases', icon: GitBranch },
    { label: 'Audit & Activity Logs', href: '/platform/audit', icon: History },
    { label: 'Incident & Alert Center', href: '/platform/incidents', icon: AlertTriangle },
    { label: 'Global Configuration', href: '/platform/config', icon: Sliders },
    {
      label: 'Owner Vault & Root Security',
      href: '/platform/owner-vault',
      icon: KeyRound,
      isVault: true,
    },
  ];

  const isActive = (href: string) => {
    if (pathname === href || pathname.startsWith(`${href}/`)) return true;
    if (href === '/platform/dashboard' && pathname === '/platform') return true;
    return false;
  };

  return (
    <aside
      className={`relative flex h-screen shrink-0 flex-col border-r border-slate-800 bg-[#0B1120] text-slate-300 transition-all duration-200 z-30 ${
        isCollapsed ? 'w-20' : 'w-[260px]'
      }`}
    >
      {/* Collapse Toggle */}
      <button
        type="button"
        onClick={() => setIsCollapsed(!isCollapsed)}
        title={isCollapsed ? 'Déplier le menu' : 'Replier le menu'}
        className="absolute -right-3.5 top-1/2 z-40 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-teal-500 bg-slate-900 text-white shadow-md transition hover:bg-slate-800 hover:scale-105"
      >
        {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
      </button>

      {/* Brand Header */}
      <div className="border-b border-slate-800/80 p-4">
        <Link href="/platform/dashboard" className="block">
          <div className="flex items-center gap-2">
            <Logo theme="dark" />
          </div>
        </Link>
        {!isCollapsed && (
          <div className="mt-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-500/30 uppercase tracking-widest">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              PRODUCTION
            </span>
            <span className="text-[10px] font-mono text-slate-500">v1.0-hq</span>
          </div>
        )}
      </div>

      {/* Switch to Tenant Admin */}
      {!isCollapsed && (
        <div className="p-3 border-b border-slate-800/60 bg-slate-900/40">
          <Link
            href="/admin/dashboard"
            className="flex items-center justify-between rounded-lg border border-slate-700/60 bg-slate-800/50 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:border-teal-500 hover:text-white transition"
          >
            <div className="flex items-center gap-2">
              <ArrowLeft className="h-3.5 w-3.5 text-teal-400" />
              <span>Espace Admin Locataire</span>
            </div>
            <span className="text-[10px] bg-slate-700 text-slate-300 px-1.5 py-0.5 rounded font-mono">
              Admin
            </span>
          </Link>
        </div>
      )}

      {/* Navigation (22 Domaines de Commandement Super Admin) */}
      <nav className="flex-1 overflow-y-auto p-2.5 space-y-0.5">
        {!isCollapsed && (
          <p className="px-2.5 pt-1 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Plateforme & Infrastructure
          </p>
        )}
        {domains.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          let linkStyle = 'text-slate-400 hover:bg-slate-800/60 hover:text-white';
          if (active) {
            linkStyle = 'bg-teal-600/20 text-teal-300 font-bold border-s-2 border-teal-400';
          } else if (item.isVault) {
            linkStyle = 'text-amber-400 hover:bg-amber-500/10 hover:text-amber-300 font-semibold';
          } else if (item.highlight) {
            linkStyle = 'text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 font-semibold';
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCollapsed ? item.label : undefined}
              className={`flex items-center gap-3 rounded-lg px-2.5 py-2 text-xs font-medium transition ${linkStyle} ${
                isCollapsed ? 'justify-center px-2' : ''
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active
                    ? 'text-teal-400'
                    : item.isVault
                      ? 'text-amber-400'
                      : item.highlight
                        ? 'text-rose-400'
                        : 'text-slate-400'
                }`}
                strokeWidth={1.5}
              />
              {!isCollapsed && (
                <span className="truncate flex-1 flex items-center justify-between">
                  <span>{item.label}</span>
                  {item.isVault && (
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 font-mono">
                      ROOT
                    </span>
                  )}
                  {item.highlight && (
                    <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-300 font-mono">
                      KILL
                    </span>
                  )}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer Owner Vault Status */}
      <div className="border-t border-slate-800 p-3 bg-slate-950/60">
        <div className={`flex items-center gap-2 ${isCollapsed ? 'justify-center' : ''}`}>
          <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          {!isCollapsed && (
            <div className="flex flex-col text-[11px] leading-tight">
              <span className="font-bold text-slate-200">HSM Vault Sécurisé</span>
              <span className="text-[10px] text-slate-500 font-mono">Zero-Knowledge Root</span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
