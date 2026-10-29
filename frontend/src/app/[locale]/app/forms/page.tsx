import { setRequestLocale } from 'next-intl/server';
import { FormsClient } from './FormsClient';

export default async function FormsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <FormsClient />;
}
