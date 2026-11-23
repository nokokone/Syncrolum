import { setRequestLocale } from 'next-intl/server';
import { AIStudioSuperadminClient } from './AIStudioSuperadminClient';

export default async function AIStudioSuperadminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <AIStudioSuperadminClient locale={locale} />;
}
