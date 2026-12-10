import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentOrg, getCurrentUser } from '@/lib/syncrolum/current-user';
import { MlmSimulatorClient } from '@/components/network-marketing/MlmSimulatorClient';

/**
 * V21 — Simulateur IA MLM.
 * Projection de revenus et paliers de rang en temps réel : 4 curseurs
 * réactifs (filleuls directs, taux de duplication, panier moyen,
 * profondeur) → calcul instantané du volume groupe, commissions
 * mensuelles, annuelles et palier atteint. Pure projection client-side,
 * pas de persistance pour cette première mouture — le bouton Partager
 * copie un résumé WhatsApp dans le presse-papier.
 */
export default async function MlmSimulatorPage({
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

  return <MlmSimulatorClient userName={user.name || 'Leader'} orgName={org.name} />;
}
