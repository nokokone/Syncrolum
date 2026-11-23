import { setRequestLocale } from 'next-intl/server';
import { AppMarketplaceCatalog } from '@/components/marketplace/AppMarketplaceCatalog';

export default async function AgencyAppMarketplacePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <AppMarketplaceCatalog
      basePath={`/${locale}/agency/app-marketplace`}
      locale={locale}
      mode="AGENCY"
    />
  );
}
