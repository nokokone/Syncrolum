'use client';

import { ReactNode } from 'react';
import { AdminSidebar } from './AdminSidebar';
import { TopBar } from '@/components/app/TopBar';
import { AskAiProvider } from '@/contexts/AskAiContext';
import { AskAiDrawer } from '@/components/ai/AskAiDrawer';

export function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AskAiProvider>
      <div className="flex h-screen overflow-hidden bg-slate-50 font-sans text-slate-900 antialiased">
        {/* 1. Sidebar Blanche 256px (ESPACE ADMIN) */}
        <AdminSidebar />

        {/* 2. Zone de Contenu Principal */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Topbar 56px */}
          <TopBar userName="Admin Locataire" />

          {/* Corps de Page Défilable */}
          <main className="flex-1 overflow-y-auto p-6">
            <div className="mx-auto w-full max-w-[1600px]">{children}</div>
          </main>
        </div>
        <AskAiDrawer />
      </div>
    </AskAiProvider>
  );
}
