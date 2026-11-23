import { setRequestLocale } from 'next-intl/server';
import { PhoneNumbersClient } from '@/components/settings/phone/PhoneNumbersClient';

export default async function PhoneNumbersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <PhoneNumbersClient />;
}
