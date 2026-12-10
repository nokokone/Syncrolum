import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { NetworkMarketingHub } from '@/components/network-marketing/NetworkMarketingHub';
import { MlmStructuralTabs } from '@/components/network-marketing/MlmStructuralTabs';

/**
 * V14 — Refonte Marketing de Réseau devenue la vue unique.
 * NetworkMarketingHub (Portefeuille Réseau & Pilotage Commercial avec
 * KPIs, flux commissions, Top performers, Accès rapides, historique
 * transactions) prend désormais la place de l'ancienne vue classique
 * `NetworkMarketingClient` (via `?legacy=true` / `?tab=…`) qui a été
 * entièrement supprimée. Plus de switch legacy — le Hub est rendu
 * directement, après les gardes-fou serveur auth + org.
 */
export default async function NetworkMarketingPage({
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

  // V23 — Barre 5-onglets structurels intégrée en tête du module (Vue
  // d'ensemble / Arbre / Duplication / Commissions / Tools). Le Hub
  // actuel (KPIs + Flux + Top performers + Historique + nav 12 modules)
  // reste le contenu complet de l'onglet "Vue d'ensemble & Rangs".
  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="mx-auto w-full max-w-[1600px] px-6 pt-8 lg:px-10">
        <MlmStructuralTabs locale={locale} />
      </div>
      <NetworkMarketingHub
        locale={locale}
        orgName={org.name}
        orgSlug={org.slug}
        userName={user.name || 'Leader'}
      />
    </div>
  );
}
