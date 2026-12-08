/* eslint-disable @typescript-eslint/no-unused-vars */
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
  ChevronsUpDown,
  LogOut,
  ArrowRightLeft,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { UniversalSwitcher } from './UniversalSwitcher';
import { AgencySidebarReturnCard } from './AgencySidebarReturnCard';

export function AgencySidebar({ locale = 'fr' }: { locale?: string }) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showSwitcherModal, setShowSwitcherModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      window.location.href = `/${locale}/login`;
    }
  }

  const navItems = [
    { label: 'Launchpad', href: `/${locale}/agency/launchpad`, icon: Rocket },
    { label: 'Tableau de bord Agence', href: `/${locale}/agency/dashboard`, icon: LayoutDashboard },
    { label: 'Configurateur SaaS', href: `/${locale}/agency/saas`, icon: Zap },
    { label: 'Prospection', href: `/${locale}/agency/prospecting`, icon: Target },
    { label: 'Sous-Comptes', href: `/${locale}/agency/sub-accounts`, icon: Building2 },
    { label: 'Snapshots', href: `/${locale}/agency/snapshots`, icon: Layers },
    { label: 'Revente', href: `/${locale}/agency/reselling`, icon: DollarSign },
    { label: 'Marketplace', href: `/${locale}/agency/marketplace`, icon: Store },
    { label: 'Bibliothèque de modèles', href: `/${locale}/agency/templates`, icon: LayoutTemplate },
    { label: 'Partenaires', href: `/${locale}/agency/partners`, icon: Award },
    { label: 'Éducation SaaS', href: `/${locale}/agency/education`, icon: GraduationCap },
    { label: 'Idées & Roadmap', href: `/${locale}/agency/ideas`, icon: Lightbulb },
    { label: 'App Mobile', href: `/${locale}/agency/mobile-app`, icon: Smartphone },
    { label: 'App Marketplace', href: `/${locale}/agency/app-marketplace`, icon: Store },
  ];

  return (
    <aside
      className={`relative flex h-screen shrink-0 flex-col bg-white border-e border-[#E3DDD2] text-[#0E1512] transition-all duration-200 z-30 select-none ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Collapse Toggle */}
      <button
        type="button"
        onClick={() => setIsCollapsed(!isCollapsed)}
        title={isCollapsed ? 'Déplier le menu' : 'Replier le menu'}
        className="absolute -right-3 top-20 z-40 flex h-6 w-6 items-center justify-center rounded-full border border-[#E3DDD2] bg-white text-[#4A5550] shadow-2xs transition hover:bg-[#FAF8F4] hover:text-[#0E1512]"
      >
        {isCollapsed ? (
          <ChevronRight className="h-3.5 w-3.5" />
        ) : (
          <ChevronLeft className="h-3.5 w-3.5" />
        )}
      </button>

      {/* Brand Header */}
      <div className="p-4 border-b border-[#E3DDD2]">
        <Link href={`/${locale}/agency/dashboard`} className="flex items-center gap-2.5">
          <Logo variant="icon" size="sm" />
          {!isCollapsed && (
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-[#0E1512]">Syncrolum</span>
              <span className="rounded px-1.5 py-0.5 text-[9px] font-bold bg-[#0E1512] text-[#1FD67A] border border-[#0E1512] uppercase tracking-wider font-mono">
                AGENCE
              </span>
            </div>
          )}
        </Link>

        {/* Universal Switcher Trigger */}
        {!isCollapsed && (
          <div className="mt-3.5">
            <button
              type="button"
              onClick={() => setShowSwitcherModal(true)}
              className="w-full flex items-center justify-between gap-2 rounded-lg bg-[#FAF8F4] border border-[#E3DDD2] px-3 py-2 text-xs font-semibold text-[#0E1512] hover:bg-[#F4F1EA] transition"
            >
              <div className="flex items-center gap-2 truncate">
                <Building2 className="h-4 w-4 text-[#0B5D35] shrink-0" />
                <span className="truncate">Vue Agence</span>
              </div>
              <ChevronsUpDown className="h-3.5 w-3.5 text-[#6E7A74] shrink-0" />
            </button>
          </div>
        )}
      </div>

      {/* Carte de retour au tableau de bord */}
      {!isCollapsed && <AgencySidebarReturnCard dashboardHref={`/${locale}/app/dashboard`} />}

      {/* Modal switcher popup */}
      {showSwitcherModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 text-slate-900">
            <UniversalSwitcher currentMode="AGENCY" />
            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setShowSwitcherModal(false)}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Items */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== `/${locale}/agency/dashboard` && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCollapsed ? item.label : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-xs transition ${
                isActive
                  ? 'bg-[#0E1512] text-[#1FD67A] font-semibold shadow-2xs'
                  : 'text-[#6E7A74] hover:text-[#0E1512] hover:bg-[#FAF8F4] font-medium'
              } ${isCollapsed ? 'justify-center px-0' : ''}`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#1FD67A]' : 'text-[#6E7A74]'}`}
              />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </div>

      {/* Bottom Section: Settings, Logout, Footer */}
      <div className="border-t border-[#E3DDD2] p-3 space-y-1">
        <Link
          href={`/${locale}/agency/settings`}
          title={isCollapsed ? 'Paramètres Agence' : undefined}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition ${
            pathname.startsWith(`/${locale}/agency/settings`)
              ? 'bg-[#0E1512] text-[#1FD67A] font-semibold shadow-2xs'
              : 'text-[#6E7A74] hover:bg-[#FAF8F4] hover:text-[#0E1512]'
          } ${isCollapsed ? 'justify-center px-0' : ''}`}
        >
          <Settings
            className={`h-4 w-4 shrink-0 ${pathname.startsWith(`/${locale}/agency/settings`) ? 'text-[#1FD67A]' : 'text-[#6E7A74]'}`}
          />
          {!isCollapsed && <span className="truncate">Paramètres Agence</span>}
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          title={isCollapsed ? 'Déconnexion' : undefined}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition disabled:opacity-60 ${
            isCollapsed ? 'justify-center px-0' : ''
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!isCollapsed && (
            <span className="truncate">{loggingOut ? 'Déconnexion...' : 'Déconnexion'}</span>
          )}
        </button>

        {!isCollapsed && (
          <div className="pt-2 px-3 text-[10px] text-[#6E7A74] font-mono flex items-center justify-between border-t border-[#E3DDD2]/60 mt-1">
            <span>Syncrolum™ V1</span>
            <span>Paris / Abidjan</span>
          </div>
        )}
      </div>
    </aside>
  );
}
