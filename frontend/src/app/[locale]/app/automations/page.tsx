import { setRequestLocale } from 'next-intl/server';
import { AutomationsClient } from './AutomationsClient';

export default async function AutomationsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AutomationsClient locale={locale} />;
}
