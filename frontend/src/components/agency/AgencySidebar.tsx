'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Rocket,
  LayoutDashboard,
  Zap,
  Target,
  Building2,
  Layers,
  DollarSign,
  Store,
  LayoutTemplate,
  Award,
  GraduationCap,
  Lightbulb,
  Smartphone,
  Settings,
  ChevronLeft,
  ChevronRight,
  Shield,
  ArrowRightLeft,
} from 'lucide-react';
import { UniversalSwitcher } from './UniversalSwitcher';

export function AgencySidebar({ locale = 'fr' }: { locale?: string }) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const navItems = [
    { label: 'Launchpad', href: `/${locale}/agency/launchpad`, icon: Rocket },
    { label: 'Tableau de bord Agence', href: `/${locale}/agency/dashboard`, icon: LayoutDashboard },
    { label: 'Configurateur SaaS', href: `/${locale}/agency/saas`, icon: Zap },
    { label: 'Prospection', href: `/${locale}/agency/prospecting`, icon: Target },
    { label: 'Sous-Comptes', href: `/${locale}/agency/sub-accounts`, icon: Building2 },
    { label: 'Snapshots', href: `/${locale}/agency/snapshots`, icon: Layers },
    { label: 'Revente', href: `/${locale}/agency/reselling`, icon: DollarSign },
    { label: 'App Marketplace', href: `/${locale}/agency/marketplace`, icon: Store },
    { label: 'Bibliothèque de modèles', href: `/${locale}/agency/templates`, icon: LayoutTemplate },
    { label: 'Partenaires', href: `/${locale}/agency/partners`, icon: Award },
    { label: 'Éducation SaaS', href: `/${locale}/agency/education`, icon: GraduationCap },
    { label: 'Idées & Roadmap', href: `/${locale}/agency/ideas`, icon: Lightbulb },
    { label: 'Application Mobile', href: `/${locale}/agency/mobile-app`, icon: Smartphone },
  ];

  return (
    <aside
      className={`relative flex h-screen shrink-0 flex-col border-r border-slate-200 bg-white transition-all duration-200 z-30 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Collapse Toggle */}
      <button
        type="button"
        onClick={() => setIsCollapsed(!isCollapsed)}
        title={isCollapsed ? 'Déplier le menu' : 'Replier le menu'}
        className="absolute -right-3.5 top-1/2 z-40 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-teal-300 bg-teal-600 text-white shadow-md transition hover:bg-teal-700 hover:scale-105"
      >
        {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
      </button>

      {/* Brand Header */}
      <div className="border-b border-slate-200 p-4">
        <Link href={`/${locale}/agency/dashboard`} className="block">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 to-teal-700 text-white shadow-sm">
              <Shield className="h-5 w-5" />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col">
                <span className="text-lg font-bold tracking-tight text-slate-900 leading-none">
                  Syncrolum
                </span>
                <span className="text-[10px] font-semibold text-teal-700 uppercase tracking-widest mt-1">
                  Mode Agence
                </span>
              </div>
            )}
          </div>
        </Link>

        {/* Universal Switcher */}
        {!isCollapsed && (
          <div className="mt-3">
            <UniversalSwitcher currentMode="AGENCY" />
          </div>
        )}
      </div>

      {/* Navigation Items */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCollapsed ? item.label : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition ${
                isActive
                  ? 'bg-teal-50 text-teal-700 border-l-2 border-teal-600 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              } ${isCollapsed ? 'justify-center px-0' : ''}`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-teal-600' : 'text-slate-400'}`} />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </div>

      {/* Settings & Bottom Link */}
      <div className="border-t border-slate-200 p-3 space-y-1">
        <Link
          href={`/${locale}/agency/settings`}
          title={isCollapsed ? 'Paramètres Agence' : undefined}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition ${
            pathname.startsWith(`/${locale}/agency/settings`)
              ? 'bg-teal-50 text-teal-700 border-l-2 border-teal-600 font-semibold'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          } ${isCollapsed ? 'justify-center px-0' : ''}`}
        >
          <Settings className="h-4 w-4 shrink-0 text-slate-400" />
          {!isCollapsed && <span className="truncate">Paramètres Agence</span>}
        </Link>

        <Link
          href={`/${locale}/app/dashboard`}
          title={isCollapsed ? 'Vue Sous-Compte' : undefined}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-teal-700 transition ${
            isCollapsed ? 'justify-center px-0' : ''
          }`}
        >
          <ArrowRightLeft className="h-4 w-4 shrink-0 text-slate-400" />
          {!isCollapsed && <span className="truncate">Retour à l’app client</span>}
        </Link>
      </div>
    </aside>
  );
}
