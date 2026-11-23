import { setRequestLocale } from 'next-intl/server';
import { PipelinesSettingsClient } from '@/components/settings/PipelinesSettingsClient';

export default async function PipelinesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <PipelinesSettingsClient />;
}
