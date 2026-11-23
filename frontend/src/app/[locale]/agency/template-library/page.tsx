import { setRequestLocale } from 'next-intl/server';
import { TemplateLibraryClient } from '@/components/marketplace/TemplateLibraryClient';

export default async function AgencyTemplateLibraryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <TemplateLibraryClient locale={locale} />;
}
