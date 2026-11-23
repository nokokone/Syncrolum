import { setRequestLocale } from 'next-intl/server';
import { TemplatesCatalogClient } from '@/components/ai-studio/TemplatesCatalogClient';

export default async function AIStudioTemplatesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <TemplatesCatalogClient locale={locale} />;
}
