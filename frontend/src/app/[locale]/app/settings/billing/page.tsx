import { setRequestLocale } from 'next-intl/server';
import { BillingSettingsClient } from '@/components/settings/BillingSettingsClient';

export default async function BillingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <BillingSettingsClient />;
}
