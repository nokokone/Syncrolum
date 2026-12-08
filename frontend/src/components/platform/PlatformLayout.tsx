/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { ReactNode } from 'react';
import { PlatformSidebar } from './PlatformSidebar';
import { TopBar } from '@/components/app/TopBar';

export function PlatformLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-slate-900 font-sans text-slate-100 antialiased">
      {/* 1. Sidebar Sombre 260px (#0B1120) */}
      <PlatformSidebar />

      {/* 2. Zone de Contenu Principal */}
      <div className="flex flex-1 flex-col overflow-hidden bg-slate-900">
        {/* Topbar adaptée au mode Super Admin */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-800 bg-[#0B1120]/90 px-6 backdrop-blur">
          <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-white tracking-tight">
              Console Super Admin · Command Center
            </span>
            <span className="rounded-full bg-teal-500/10 px-2 py-0.5 text-[10px] font-bold text-teal-400 border border-teal-500/30">
              PROD CLUSTER 01
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>SLA 99.99%</span>
            </div>
            <div className="h-4 w-px bg-slate-800" />
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0F766E] text-white shadow-xs ring-2 ring-[#0F766E]/20">
                <span className="text-xs font-bold font-mono">SA</span>
              </div>
              <div className="hidden lg:flex flex-col text-start">
                <span className="text-xs font-bold text-white leading-tight">Super Admin</span>
                <span className="text-[10px] text-teal-400 font-mono">Root Authority</span>
              </div>
            </div>
          </div>
        </header>

        {/* Corps de Page Défilable */}
        <main className="flex-1 overflow-y-auto p-6 bg-slate-900">
          <div className="mx-auto w-full max-w-[1600px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
