import { setRequestLocale } from 'next-intl/server';
import { SupportClient } from './SupportClient';

export default async function SupportPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SupportClient />;
}
