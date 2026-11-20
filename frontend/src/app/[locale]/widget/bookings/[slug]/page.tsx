import { setRequestLocale } from 'next-intl/server';
import { BookingWidgetClient } from './BookingWidgetClient';

export default async function BookingWidgetPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { locale, slug } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);

  const oneTimeToken = typeof sp.token === 'string' ? sp.token : null;

  return <BookingWidgetClient slug={slug} oneTimeToken={oneTimeToken} />;
}
