import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';

export default async function DuplicationRedirectPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  redirect(`/${locale}/app/network-marketing?tab=duplication`);
}
