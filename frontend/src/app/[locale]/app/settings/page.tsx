import { setRequestLocale } from 'next-intl/server';
import { IvorySettingsPage } from '@/components/settings/IvorySettingsPage';
import { SubAccountGeneralSettingsClient } from '@/components/settings/SubAccountGeneralSettingsClient';

export default async function SettingsRootPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ view?: string }>;
}) {
  const { locale } = await params;
  const query = (await searchParams) || {};
  setRequestLocale(locale);

  if (query.view === 'advanced') {
    return <SubAccountGeneralSettingsClient />;
  }

  return <IvorySettingsPage />;
}
