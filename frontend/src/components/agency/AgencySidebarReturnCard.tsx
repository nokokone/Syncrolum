'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, LayoutDashboard } from 'lucide-react';
import { BrandButton } from '@/components/brand/BrandButton';

interface AgencySidebarReturnCardProps {
  dashboardHref?: string;
  onReturn?: () => void;
}

export function AgencySidebarReturnCard({
  dashboardHref = '/fr/app/dashboard',
  onReturn,
}: AgencySidebarReturnCardProps) {
  const router = useRouter();

  const handleReturn = () => {
    if (onReturn) {
      onReturn();
      return;
    }
    router.push(dashboardHref);
  };

  return (
    <div className="p-3 border-b border-[#E3DDD2] bg-[#FAF8F4] space-y-2">
      <div className="flex items-center justify-between text-[10px] font-mono font-semibold uppercase tracking-wider text-[#6E7A74]">
        <span>Vue Agence active</span>
        <span className="w-2 h-2 rounded-full bg-[#1FD67A]" />
      </div>

      <BrandButton
        variant="dark"
        size="sm"
        onClick={handleReturn}
        className="w-full justify-between"
      >
        <span className="inline-flex items-center gap-2">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Tableau de bord</span>
        </span>
        <LayoutDashboard className="w-3.5 h-3.5 opacity-80" />
      </BrandButton>
    </div>
  );
}
