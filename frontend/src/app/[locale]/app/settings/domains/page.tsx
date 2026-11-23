import { setRequestLocale } from 'next-intl/server';
import { DomainsClient } from '@/components/settings/DomainsClient';

export default async function DomainsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <DomainsClient />;
}
