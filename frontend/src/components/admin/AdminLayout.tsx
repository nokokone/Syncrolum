'use client';

import { ReactNode } from 'react';
import { AdminSidebar } from './AdminSidebar';
import { TopBar } from '@/components/app/TopBar';
import { AskAiProvider } from '@/contexts/AskAiContext';
import { AskAiDrawer } from '@/components/ai/AskAiDrawer';

export function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AskAiProvider>
      {/* Shell admin — charter ivoire (#F4F1EA) + texte ink (#0E1512). */}
      <div className="flex h-screen overflow-hidden bg-[#F4F1EA] font-sans text-[#0E1512] antialiased">
        {/* 1. Sidebar blanche 256px (ESPACE ADMIN) */}
        <AdminSidebar />

        {/* 2. Zone de contenu principal */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Topbar 56px */}
          <TopBar userName="Admin Locataire" />

          {/* Corps de page défilable */}
          <main className="flex-1 overflow-y-auto p-6">
            <div className="mx-auto w-full max-w-[1600px]">{children}</div>
          </main>
        </div>
        <AskAiDrawer />
      </div>
    </AskAiProvider>
  );
}
