import { setRequestLocale } from 'next-intl/server';
import { ScoringSettingsClient } from '@/components/settings/ScoringSettingsClient';

export default async function ScoringSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ScoringSettingsClient />;
}
