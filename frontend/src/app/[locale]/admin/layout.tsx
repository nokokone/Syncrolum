import { setRequestLocale } from 'next-intl/server';
import { AdminLayout } from '@/components/admin/AdminLayout';

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <AdminLayout>{children}</AdminLayout>;
}
