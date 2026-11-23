import { setRequestLocale } from 'next-intl/server';
import { WhatsAppSettingsClient } from '@/components/settings/WhatsAppSettingsClient';

export default async function WhatsAppSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <WhatsAppSettingsClient />;
}
