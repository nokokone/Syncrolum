// src/components/dashboard/DashboardQuickModesBar.tsx
'use client';

import React from 'react';
import { ActiveSubAccount } from '@/types/workspace';

interface Props {
  subAccount: ActiveSubAccount;
  activeMode: 'standard' | 'mobile' | 'network' | 'healthcare';
  onChangeMode: (mode: 'standard' | 'mobile' | 'network' | 'healthcare') => void;
}

export function DashboardQuickModesBar({ subAccount, activeMode, onChangeMode }: Props) {
  const getButtonClass = (mode: 'standard' | 'mobile' | 'network' | 'healthcare') =>
    activeMode === mode
      ? 'bg-[#0E1512] text-[#1FD67A] border-[#0E1512] font-semibold'
      : 'bg-white text-[#4A5550] border-[#E3DDD2] hover:bg-[#FAF8F4] hover:text-[#0E1512] font-medium';

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <button
        type="button"
        onClick={() => onChangeMode('standard')}
        className={`h-8 px-3 rounded-[10px] text-xs border transition-colors ${getButtonClass(
          'standard',
        )}`}
      >
        Standard
      </button>

      {subAccount.sector === 'healthcare' && (
        <button
          type="button"
          onClick={() => onChangeMode('healthcare')}
          className={`h-8 px-3 rounded-[10px] text-xs border transition-colors ${getButtonClass(
            'healthcare',
          )}`}
        >
          Clinique Santé
        </button>
      )}

      <button
        type="button"
        onClick={() => onChangeMode('mobile')}
        className={`h-8 px-3 rounded-[10px] text-xs border transition-colors ${getButtonClass(
          'mobile',
        )}`}
      >
        App Mobile
      </button>

      {subAccount.mlmEnabled && (
        <button
          type="button"
          onClick={() => onChangeMode('network')}
          className={`h-8 px-3 rounded-[10px] text-xs border transition-colors ${getButtonClass(
            'network',
          )}`}
        >
          Marketing de Réseau
        </button>
      )}
    </div>
  );
}
