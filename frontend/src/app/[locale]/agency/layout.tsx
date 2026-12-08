import React from 'react';
import { setRequestLocale } from 'next-intl/server';
import { AgencySidebar } from '@/components/agency/AgencySidebar';
import { AgencyNavigationHeader } from '@/components/agency/AgencyNavigationHeader';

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
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512] flex">
      <AgencySidebar locale={locale} />
      <div className="flex-1 min-w-0 flex flex-col">
        <AgencyNavigationHeader dashboardHref={`/${locale}/app/dashboard`} />
        <main className="flex-1 p-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
