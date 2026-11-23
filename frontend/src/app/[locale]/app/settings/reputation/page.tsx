import { setRequestLocale } from 'next-intl/server';
import { ReputationSettingsClient } from '@/components/settings/ReputationSettingsClient';

export default async function ReputationSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ReputationSettingsClient />;
}
