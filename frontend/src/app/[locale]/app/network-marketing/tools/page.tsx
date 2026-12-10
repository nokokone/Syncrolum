import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentOrg, getCurrentUser } from '@/lib/syncrolum/current-user';
import { MlmStructuralTabs } from '@/components/network-marketing/MlmStructuralTabs';
import { MlmToolsClient } from '@/components/network-marketing/MlmToolsClient';

/**
 * V23 — Onglet structurel « Tunnels & Outils d'Équipe ». Monte la
 * barre 5-onglets structurelle puis le client qui agrège les Share
 * Funnels (V20) et les raccourcis vers Prospection IA (V22), Station
 * RezoBrain IA (V9) et Duplication (V17).
 */
export default async function MlmToolsPage({ params }: { params: Promise<{ locale: string }> }) {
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
        <MlmToolsClient locale={locale} />
      </div>
    </div>
  );
}
