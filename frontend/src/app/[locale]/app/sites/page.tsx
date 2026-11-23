import { setRequestLocale } from 'next-intl/server';
import { SitesHubClient } from '@/components/sites/SitesHubClient';

export default async function SitesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SitesHubClient locale={locale} />;
}
