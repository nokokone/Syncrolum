// src/components/brand/SyncrolumShell.tsx
'use client';

import React from 'react';
import {
  LayoutDashboard,
  Users,
  Megaphone,
  Workflow,
  Cpu,
  GraduationCap,
  CreditCard,
  Settings,
  Search,
  Bell,
  HelpCircle,
} from 'lucide-react';

export interface NavEntry {
  id: string;
  label: string;
  href: string;
  icon:
    | 'dashboard'
    | 'crm'
    | 'marketing'
    | 'automations'
    | 'ai'
    | 'courses'
    | 'payments'
    | 'settings';
}

const ICON_MAP = {
  dashboard: LayoutDashboard,
  crm: Users,
  marketing: Megaphone,
  automations: Workflow,
  ai: Cpu,
  courses: GraduationCap,
  payments: CreditCard,
  settings: Settings,
};

interface SyncrolumShellProps {
  activeNavId: string;
  workspaceName: string;
  workspaceCode: string;
  navItems: NavEntry[];
  onNavigate: (item: NavEntry) => void;
  children: React.ReactNode;
}

export function SyncrolumShell({
  activeNavId,
  workspaceName,
  workspaceCode,
  navItems,
  onNavigate,
  children,
}: SyncrolumShellProps) {
  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512] flex">
      {/* Sidebar ivoire épurée */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between bg-white border-e border-[#E3DDD2]">
        <div>
          <div className="h-16 px-5 border-b border-[#E3DDD2] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-[#0E1512] text-[#1FD67A] font-mono text-xs font-bold flex items-center justify-center">
                S
              </span>
              <span className="text-base font-bold tracking-tight text-[#0E1512]">Syncrolum</span>
            </div>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[#F4F1EA] text-[#4A5550] border border-[#E3DDD2]">
              ALL-IN-ONE
            </span>
          </div>

          <div className="p-3 border-b border-[#E3DDD2]">
            <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#E3DDD2]">
              <div className="text-xs font-semibold text-[#0E1512] truncate">{workspaceName}</div>
              <div className="text-[11px] font-mono text-[#6E7A74] mt-0.5">{workspaceCode}</div>
            </div>
          </div>

          <nav className="p-3 space-y-1" aria-label="Navigation principale">
            {navItems.map((item) => {
              const IconComponent = ICON_MAP[item.icon];
              const isActive = item.id === activeNavId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[13px] transition-colors text-left ${
                    isActive
                      ? 'bg-[#1FD67A]/15 text-[#0E1512] font-semibold'
                      : 'text-[#4A5550] hover:bg-[#F4F1EA] hover:text-[#0E1512] font-medium'
                  }`}
                >
                  <IconComponent
                    className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#0B5D35]' : 'text-[#6E7A74]'}`}
                    strokeWidth={1.75}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Panneau sombre stratégique discret en bas de sidebar */}
        <div className="p-3">
          <div className="rounded-xl bg-[#0E1512] text-[#F4F1EA] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-[#1FD67A] font-semibold">● SYSTÈME ACTIF</span>
              <span className="text-[#9AA6A0]">GMT+0</span>
            </div>
            <p className="text-xs text-[#9AA6A0] leading-snug">
              Synchronisation temps réel des espaces et flux opérationnels.
            </p>
          </div>
        </div>
      </aside>

      {/* Conteneur principal */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white/90 backdrop-blur-xs border-b border-[#E3DDD2] px-6 flex items-center justify-between gap-4">
          <div className="relative w-full max-w-sm">
            <Search className="w-4 h-4 text-[#6E7A74] absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher un dossier, contact ou module..."
              className="w-full h-9 ps-9 pe-3 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-xs text-[#0E1512] placeholder:text-[#6E7A74] focus:outline-none focus:border-[#0E1512]"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Notifications"
              className="w-9 h-9 rounded-[10px] border border-[#E3DDD2] bg-white hover:bg-[#FAF8F4] text-[#4A5550] flex items-center justify-center"
            >
              <Bell className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Aide"
              className="w-9 h-9 rounded-[10px] border border-[#E3DDD2] bg-white hover:bg-[#FAF8F4] text-[#4A5550] flex items-center justify-center"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <span className="h-9 px-3 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] text-xs font-mono font-semibold text-[#0E1512] flex items-center">
              FR
            </span>
            <div className="ps-2 flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-[#0E1512] text-[#1FD67A] text-xs font-semibold flex items-center justify-center">
                KN
              </span>
              <span className="hidden sm:inline text-xs font-semibold text-[#0E1512]">
                Koné Noko
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
