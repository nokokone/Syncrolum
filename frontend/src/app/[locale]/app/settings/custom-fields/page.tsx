import { setRequestLocale } from 'next-intl/server';
import { CustomFieldsClient } from '@/components/settings/CustomFieldsClient';

export default async function CustomFieldsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <CustomFieldsClient />;
}
