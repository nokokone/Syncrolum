import { setRequestLocale } from 'next-intl/server';
import { DealDetailClient } from './DealDetailClient';

export default async function DealDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <DealDetailClient dealId={id} />;
}
