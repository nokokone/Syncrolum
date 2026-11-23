import { setRequestLocale } from 'next-intl/server';
import { StaffClient } from '@/components/settings/StaffClient';

export default async function StaffPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <StaffClient />;
}
