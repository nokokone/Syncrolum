import { setRequestLocale } from 'next-intl/server';
import { WhiteLabelBuilderClient } from '@/components/mobile-app/WhiteLabelBuilderClient';

export default async function WhiteLabelBuilderPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <WhiteLabelBuilderClient locale={locale} />;
}
