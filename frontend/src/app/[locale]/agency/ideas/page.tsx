import { setRequestLocale } from 'next-intl/server';
import { IdeasRoadmapClient } from '@/components/marketplace/IdeasRoadmapClient';

export default async function AgencyIdeasPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <IdeasRoadmapClient locale={locale} />;
}
