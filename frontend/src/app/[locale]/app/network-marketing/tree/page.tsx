import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { NetworkTree } from '@/components/network-marketing/NetworkTree';

export default async function NetworkMarketingTreePage({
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

  // V26 — barre V23 retirée (double nav confuse signalée par le user).
  return <NetworkTree locale={locale} userName={user.name || 'Leader'} orgName={org.name} />;
}
