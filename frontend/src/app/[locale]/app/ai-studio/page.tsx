import { setRequestLocale } from 'next-intl/server';
import { AIStudioHomeClient } from '@/components/ai-studio/AIStudioHomeClient';

export default async function AIStudioPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <AIStudioHomeClient locale={locale} />;
}
