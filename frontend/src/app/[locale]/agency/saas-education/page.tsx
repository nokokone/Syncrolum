import { setRequestLocale } from 'next-intl/server';
import { SaasEducationClient } from '@/components/marketplace/SaasEducationClient';

export default async function AgencySaasEducationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <SaasEducationClient locale={locale} />;
}
