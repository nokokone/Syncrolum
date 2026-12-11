import React, { Suspense } from 'react';
import { AppWorkspaceShell } from '@/components/app/AppWorkspaceShell';

export const metadata = {
  title: 'Tableau de bord All-in-One — Syncrolum OS V2',
};

function Fallback() {
  return (
    <div className="min-h-screen bg-[#F4F1EA] p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="h-14 animate-pulse rounded-[16px] bg-[#E3DDD2]/70" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="h-24 animate-pulse rounded-[16px] bg-[#E3DDD2]/70" />
          <div className="h-24 animate-pulse rounded-[16px] bg-[#E3DDD2]/70" />
          <div className="h-24 animate-pulse rounded-[16px] bg-[#E3DDD2]/70" />
          <div className="h-24 animate-pulse rounded-[16px] bg-[#E3DDD2]/70" />
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Fallback />}>
      <AppWorkspaceShell activeModule="overview" />
    </Suspense>
  );
}
