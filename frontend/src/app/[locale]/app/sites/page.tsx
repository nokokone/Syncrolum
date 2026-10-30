import { setRequestLocale } from 'next-intl/server';
import { SitesClient } from './SitesClient';

export default async function SitesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SitesClient />;
}
