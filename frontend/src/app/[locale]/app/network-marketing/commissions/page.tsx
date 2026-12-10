import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentOrg, getCurrentUser } from '@/lib/syncrolum/current-user';
import { MlmStructuralTabs } from '@/components/network-marketing/MlmStructuralTabs';
import { MlmCommissionsClient } from '@/components/network-marketing/MlmCommissionsClient';

/**
 * V23 — Onglet structurel « Commissions & Primes » du Marketing de
 * Réseau. Monte la barre 5-onglets structurelle puis le client qui
 * consomme /api/syncrolum/network-marketing/stats pour afficher les
 * commissions sous un angle dédié (KPI, breakdown, progression vers
 * objectif, raccourci RezoPay).
 */
export default async function MlmCommissionsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="mx-auto w-full max-w-[1600px] space-y-6 px-6 py-8 lg:px-10">
        <MlmStructuralTabs locale={locale} />
        <MlmCommissionsClient locale={locale} />
      </div>
    </div>
  );
}
