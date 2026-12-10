import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentOrg, getCurrentUser } from '@/lib/syncrolum/current-user';
import { MlmProspectionClient } from '@/components/network-marketing/MlmProspectionClient';

/**
 * V22 — Prospection IA MLM.
 * Pool de templates localisés (segment × pain point × canal × langue)
 * + substitution serveur déterministe. Pas de LLM distant : le script
 * est généré côté serveur par simple remplacement des placeholders
 * {{prenom}} {{secteur}} {{pays}} {{cta}}. Rate-limitée à 60 gen/min/org.
 */
export default async function MlmProspectionPage({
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
    <MlmProspectionClient locale={locale} userName={user.name || 'Leader'} orgName={org.name} />
  );
}
