import { setRequestLocale } from 'next-intl/server';
import { PartnersDirectoryClient } from '@/components/marketplace/PartnersDirectoryClient';

export default async function AgencyPartnersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <PartnersDirectoryClient locale={locale} />;
}
