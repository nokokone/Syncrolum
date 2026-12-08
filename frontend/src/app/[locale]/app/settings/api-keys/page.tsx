import { setRequestLocale } from 'next-intl/server';
import { ApiKeysSettingsClient } from '@/components/settings/ApiKeysSettingsClient';

export default async function ApiKeysSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ApiKeysSettingsClient />;
}
