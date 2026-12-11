import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { NetworkMarketingHub } from '@/components/network-marketing/NetworkMarketingHub';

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

  // V26 — La barre structurelle V23 a été retirée (double nav confuse +
  // débordement signalés par le user). Le Hub tient désormais seul la
  // navigation complète via QuickLinksCard refondue en flex-wrap.
  return (
    <NetworkMarketingHub
      locale={locale}
      orgName={org.name}
      orgSlug={org.slug}
      userName={user.name || 'Leader'}
    />
  );
}
