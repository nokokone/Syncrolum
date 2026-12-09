/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { ReactNode } from 'react';
import { PlatformSidebar } from './PlatformSidebar';
import { TopBar } from '@/components/app/TopBar';

export function PlatformLayout({ children }: { children: ReactNode }) {
  return (
    // Shell Super Admin — charter dark panel (#0E1512) avec le radial-gradient
    // dot pattern. Les séparateurs sont en #1F2B26 (border-dark-subtle), les
    // accents en signature green #1FD67A, et la topbar en #151F1B (elevated).
    <div
      className="flex h-screen overflow-hidden bg-[#0E1512] font-sans text-[#F4F1EA] antialiased"
      style={{
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
    >
      {/* 1. Sidebar sombre 260px */}
      <PlatformSidebar />

      {/* 2. Zone de contenu principal */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Topbar en #151F1B (elevated dark), séparateurs #1F2B26, accents #1FD67A */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#1F2B26] bg-[#151F1B]/90 px-6 backdrop-blur">
          <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-white tracking-tight">
              Console Super Admin · Command Center
            </span>
            <span className="rounded-full bg-[#1FD67A]/10 px-2 py-0.5 text-[10px] font-bold text-[#1FD67A] border border-[#1FD67A]/30 font-mono uppercase tracking-wider">
              PROD CLUSTER 01
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-[#9AA6A0] font-mono">
              <span className="h-2 w-2 rounded-full bg-[#1FD67A]" />
              <span>SLA 99.99%</span>
            </div>
            <div className="h-4 w-px bg-[#1F2B26]" />
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1FD67A] text-[#0E1512] shadow-xs ring-2 ring-[#1FD67A]/25">
                <span className="text-xs font-bold font-mono">SA</span>
              </div>
              <div className="hidden lg:flex flex-col text-start">
                <span className="text-xs font-bold text-white leading-tight">Super Admin</span>
                <span className="text-[10px] text-[#1FD67A] font-mono">Root Authority</span>
              </div>
            </div>
          </div>
        </header>

        {/* Corps de page défilable */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto w-full max-w-[1600px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
