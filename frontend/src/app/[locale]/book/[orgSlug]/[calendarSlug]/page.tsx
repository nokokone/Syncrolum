import { setRequestLocale } from 'next-intl/server';
import { BookingWidgetClient } from '@/app/[locale]/widget/bookings/[slug]/BookingWidgetClient';

export default async function BookOrgCalendarPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; orgSlug: string; calendarSlug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { locale, calendarSlug } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);

  const oneTimeToken = typeof sp.token === 'string' ? sp.token : null;

  return <BookingWidgetClient slug={calendarSlug} oneTimeToken={oneTimeToken} />;
}
