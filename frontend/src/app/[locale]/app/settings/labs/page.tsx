import { setRequestLocale } from 'next-intl/server';
import { LabsSettingsClient } from '@/components/settings/LabsSettingsClient';

export default async function LabsSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <LabsSettingsClient />;
}
