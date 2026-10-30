import { setRequestLocale } from 'next-intl/server';
import { SiteDetailClient } from './SiteDetailClient';

export default async function SiteDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <SiteDetailClient siteId={id} />;
}
