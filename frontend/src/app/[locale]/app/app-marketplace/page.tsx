import { setRequestLocale } from 'next-intl/server';
import { AppMarketplaceCatalog } from '@/components/marketplace/AppMarketplaceCatalog';

export default async function SubAccountAppMarketplacePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <AppMarketplaceCatalog
      basePath={`/${locale}/app/app-marketplace`}
      locale={locale}
      mode="SUBACCOUNT"
    />
  );
}
