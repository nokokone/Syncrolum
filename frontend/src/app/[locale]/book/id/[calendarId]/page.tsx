import { setRequestLocale } from 'next-intl/server';
import { BookingWidgetClient } from '@/app/[locale]/widget/bookings/[slug]/BookingWidgetClient';

export default async function BookByIdPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; calendarId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { locale, calendarId } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);

  const oneTimeToken = typeof sp.token === 'string' ? sp.token : null;

  return <BookingWidgetClient slug={calendarId} oneTimeToken={oneTimeToken} />;
}
