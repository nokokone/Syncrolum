import { setRequestLocale } from 'next-intl/server';
import { ServicesMarketplaceClient } from '@/components/marketplace/ServicesMarketplaceClient';

export default async function AgencyServicesMarketplacePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ServicesMarketplaceClient locale={locale} />;
}
