import { setRequestLocale } from 'next-intl/server';
import { SyncrolumLandingPage } from '@/components/landing/SyncrolumLandingPage';

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SyncrolumLandingPage locale={locale} />;
}
