import { setRequestLocale } from 'next-intl/server';
import { AppMarketplaceDetail } from '@/components/marketplace/AppMarketplaceDetail';

export default async function SubAccountAppMarketplaceDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  return (
    <AppMarketplaceDetail
      slug={slug}
      basePath={`/${locale}/app/app-marketplace`}
      locale={locale}
      mode="SUBACCOUNT"
    />
  );
}
