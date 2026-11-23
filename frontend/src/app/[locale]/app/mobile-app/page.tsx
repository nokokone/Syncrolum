import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { SubAccountMobileAppClient } from '@/components/mobile-app/SubAccountMobileAppClient';

export default async function SubAccountMobileAppPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser().catch(() => null);
  if (!user) redirect(`/${locale}/login`);

  const org = await getCurrentOrg(user.id).catch(() => null);
  if (!org) redirect(`/${locale}/onboarding`);

  return <SubAccountMobileAppClient locale={locale} />;
}
