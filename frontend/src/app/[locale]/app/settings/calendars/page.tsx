import { setRequestLocale } from 'next-intl/server';
import { CalendarsSettingsClient } from '@/components/settings/CalendarsSettingsClient';

export default async function CalendarsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <CalendarsSettingsClient />;
}
