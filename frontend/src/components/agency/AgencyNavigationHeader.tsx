'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, LayoutDashboard, Building2, ChevronRight } from 'lucide-react';
import { BrandButton } from '@/components/brand/BrandButton';
import { WorkspaceAccount } from '@/types/accountSwitcher';

interface AgencyNavigationHeaderProps {
  agencyName?: string;
  activeSubAccount?: WorkspaceAccount | null;
  dashboardHref?: string;
  onReturnToDashboard?: () => void;
  onSwitchToSubAccount?: (subAccount: WorkspaceAccount) => void;
}

export function AgencyNavigationHeader({
  agencyName = 'Organisation Principale',
  activeSubAccount,
  dashboardHref = '/fr/app/dashboard',
  onReturnToDashboard,
  onSwitchToSubAccount,
}: AgencyNavigationHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onReturnToDashboard) {
      onReturnToDashboard();
      return;
    }
    router.push(dashboardHref);
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-[#E3DDD2] px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
      {/* Gauche : Bouton de retour immédiat + Fil d'Ariane */}
      <div className="flex items-center gap-3 min-w-0">
        <BrandButton
          variant="secondary"
          size="sm"
          onClick={handleBack}
          aria-label="Retour au tableau de bord principal"
          className="shrink-0"
        >
          <ArrowLeft className="w-4 h-4 text-[#0E1512]" />
          <span>Retour au tableau de bord</span>
        </BrandButton>

        <nav
          aria-label="Fil d'Ariane Mode Agence"
          className="hidden md:flex items-center gap-1.5 text-xs text-[#6E7A74] truncate"
        >
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0E1512] text-[#1FD67A] font-mono text-[11px] font-semibold">
            <Building2 className="w-3.5 h-3.5" />
            <span>MODE AGENCE</span>
          </span>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <span className="font-semibold text-[#0E1512] truncate">{agencyName}</span>
        </nav>
      </div>

      {/* Droite : Bascule rapide vers le dernier sous-compte ou le dashboard */}
      <div className="flex items-center gap-2 shrink-0">
        {activeSubAccount && onSwitchToSubAccount && (
          <BrandButton
            variant="ghost"
            size="sm"
            onClick={() => onSwitchToSubAccount(activeSubAccount)}
            className="hidden sm:inline-flex"
          >
            <span className="truncate max-w-[160px]">Ouvrir : {activeSubAccount.name}</span>
          </BrandButton>
        )}

        <BrandButton variant="primary" size="sm" onClick={handleBack}>
          <LayoutDashboard className="w-3.5 h-3.5" />
          <span>Tableau de bord principal</span>
        </BrandButton>
      </div>
    </header>
  );
}
