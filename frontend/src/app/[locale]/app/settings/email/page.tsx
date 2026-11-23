import { setRequestLocale } from 'next-intl/server';
import { EmailSettingsClient } from '@/components/settings/EmailSettingsClient';

export default async function EmailSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <EmailSettingsClient />;
}
