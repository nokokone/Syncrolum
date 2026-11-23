import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';

export default async function AffiliatesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  redirect(`/${locale}/app/marketing/affiliates`);
}
