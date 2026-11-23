import { setRequestLocale } from 'next-intl/server';
import { IntegrationsSettingsClient } from '@/components/settings/IntegrationsSettingsClient';

export default async function IntegrationsSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <IntegrationsSettingsClient />;
}
