// src/components/dashboard/SectorAwareSidebarSection.tsx
'use client';

import React from 'react';
import { ActiveSubAccount } from '@/types/workspace';

interface Props {
  subAccount: ActiveSubAccount;
  onSelectView: (viewPath: string) => void;
}

export function SectorAwareSidebarSection({ subAccount, onSelectView }: Props) {
  // Affiché uniquement si le sous-compte est configuré pour le secteur Santé
  if (subAccount.sector !== 'healthcare') {
    return null;
  }

  return (
    <div className="pt-3 mt-3 border-t border-slate-200 space-y-1">
      <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-teal-700">
        Santé & Clinique
      </p>
      <button
        type="button"
        onClick={() => onSelectView('/health/pipeline')}
        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-teal-800 hover:bg-teal-50 transition-colors text-left"
      >
        <span>Pipeline Soins</span>
      </button>
      <button
        type="button"
        onClick={() => onSelectView('/health/consultation')}
        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors text-left"
      >
        <span>Cockpit Consultation</span>
      </button>
      <button
        type="button"
        onClick={() => onSelectView('/health/cash-closing')}
        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors text-left"
      >
        <span>Arrêté de Caisse</span>
      </button>
    </div>
  );
}
