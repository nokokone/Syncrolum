import { setRequestLocale } from 'next-intl/server';
import { ObjectsClient } from '@/components/settings/ObjectsClient';

export default async function ObjectsOpportunitiesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ObjectsClient locale={locale} />;
}
