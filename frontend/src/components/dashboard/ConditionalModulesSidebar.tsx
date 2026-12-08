'use client';

import React from 'react';
import { ActiveSubAccount } from '@/types/workspace';

interface Props {
  subAccount: ActiveSubAccount;
  onNavigate: (path: string) => void;
}

export function ConditionalModulesSidebar({ subAccount, onNavigate }: Props) {
  const showHealthcare = subAccount.sector === 'healthcare';
  const showMlm = Boolean(subAccount.mlmEnabled);

  if (!showHealthcare && !showMlm) {
    return null;
  }

  return (
    <div className="pt-3 mt-3 border-t border-slate-200 space-y-2">
      {showHealthcare && (
        <div className="space-y-1">
          <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-teal-700">
            Santé & Clinique
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/health/pipeline')}
            className="w-full flex items-center px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 text-left"
          >
            Pipeline Soins
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/health/consultation')}
            className="w-full flex items-center px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 text-left"
          >
            Cockpit Consultation
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/health/cash-closing')}
            className="w-full flex items-center px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 text-left"
          >
            Arrêté de Caisse
          </button>
        </div>
      )}

      {showMlm && (
        <div className="space-y-1">
          <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-teal-700">
            Marketing de Réseau
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/network/tree')}
            className="w-full flex items-center px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 text-left"
          >
            Arbre & Commissions
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/network/sprints')}
            className="w-full flex items-center px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 text-left"
          >
            Closing IA & Sprints
          </button>
        </div>
      )}
    </div>
  );
}
