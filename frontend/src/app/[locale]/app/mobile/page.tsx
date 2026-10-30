import { setRequestLocale } from 'next-intl/server';
import { MobileClient } from './MobileClient';

export default async function MobilePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <MobileClient />;
}
