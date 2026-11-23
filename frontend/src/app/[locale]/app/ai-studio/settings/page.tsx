import { setRequestLocale } from 'next-intl/server';
import { AIStudioSettingsClient } from '@/components/ai-studio/AIStudioSettingsClient';

export default async function AIStudioSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <AIStudioSettingsClient locale={locale} />;
}
