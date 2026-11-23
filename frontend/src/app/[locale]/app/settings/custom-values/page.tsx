import { setRequestLocale } from 'next-intl/server';
import { CustomValuesClient } from '@/components/settings/CustomValuesClient';

export default async function CustomValuesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <CustomValuesClient />;
}
