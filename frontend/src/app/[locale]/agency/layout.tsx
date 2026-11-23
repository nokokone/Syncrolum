import React from 'react';
import { setRequestLocale } from 'next-intl/server';
import { AgencySidebar } from '@/components/agency/AgencySidebar';

export default async function AgencyLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      <AgencySidebar locale={locale} />
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
