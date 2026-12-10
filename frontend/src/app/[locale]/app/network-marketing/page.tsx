import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { NetworkMarketingRefonteView } from '@/components/network-marketing/NetworkMarketingRefonteView';

/**
 * V13 — Refonte Marketing de Réseau.
 * L'ancien Hub charter v2 (`NetworkMarketingHub`) et son fallback
 * `NetworkMarketingClient` (via `?legacy=true` / `?tab=…`) sont retirés.
 * La page rend désormais directement `NetworkMarketingRefonteView`
 * (5 onglets client : overview, genealogy, duplication, commissions,
 * funnels). Les gardes-fou serveur (auth + org) restent en place : sans
 * eux, un visiteur non authentifié peut atteindre la vue.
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

  return <NetworkMarketingRefonteView />;
}
