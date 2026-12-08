import { setRequestLocale } from 'next-intl/server';
import { AdminSectionClient } from '@/components/admin/AdminSectionClient';

export default async function AdminDynamicSectionPage({
  params,
}: {
  params: Promise<{ locale: string; section: string }>;
}) {
  const { locale, section } = await params;
  setRequestLocale(locale);

  return <AdminSectionClient section={section} locale={locale} />;
}
