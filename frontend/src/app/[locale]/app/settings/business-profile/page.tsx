import { setRequestLocale } from 'next-intl/server';
import { BusinessProfileClient } from '@/components/settings/BusinessProfileClient';

export default async function BusinessProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <BusinessProfileClient />;
}
