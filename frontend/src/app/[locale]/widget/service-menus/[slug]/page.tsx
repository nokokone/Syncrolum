import { setRequestLocale } from 'next-intl/server';
import { ServiceMenuWidgetClient } from './ServiceMenuWidgetClient';

export default async function ServiceMenuWidgetPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  return <ServiceMenuWidgetClient slug={slug} />;
}
