import { setRequestLocale } from 'next-intl/server';
import { TagsSettingsClient } from '@/components/settings/TagsSettingsClient';

export default async function TagsSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <TagsSettingsClient />;
}
