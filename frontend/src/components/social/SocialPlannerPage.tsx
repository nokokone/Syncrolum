'use client';

import React, { useState } from 'react';
import { MultiBusinessSocialPlanner } from '@/components/social/MultiBusinessSocialPlanner';
import { SubAccountContext } from '@/types/subAccount';
import { DEFAULT_SUB_ACCOUNT, SECTOR_LABELS } from '@/config/sectorPresets';

export default function SocialPlannerPage() {
  const [activeAccount, setActiveAccount] = useState<SubAccountContext>(DEFAULT_SUB_ACCOUNT);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#131b2e]">
      {/* Barre supérieure d'état dynamique de l'espace */}
      <div className="bg-[#0F172A] text-slate-300 px-6 py-2.5 text-xs flex items-center justify-between border-b border-slate-800 shadow-xs">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1.5 font-semibold text-teal-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Sous-compte actif : {activeAccount.name} ({activeAccount.id})
          </span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-300">
            Secteur :{' '}
            <strong className="text-white">
              {SECTOR_LABELS[activeAccount.sector] || activeAccount.sector}
            </strong>
          </span>
          <span className="text-slate-600">|</span>
          <span>
            Fuseau : <strong className="text-slate-200">{activeAccount.timezone}</strong>
          </span>
        </div>
        <span className="font-mono text-[11px] text-emerald-300 hidden sm:inline">
          Syncrolum OS V2 • Multi-Métiers & Multi-Comptes
        </span>
      </div>

      <main className="max-w-[1600px] mx-auto p-6">
        <MultiBusinessSocialPlanner
          initialSubAccount={activeAccount}
          onAccountChange={setActiveAccount}
        />
      </main>
    </div>
  );
}
