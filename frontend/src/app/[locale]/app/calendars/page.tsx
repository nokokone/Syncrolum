import { setRequestLocale } from 'next-intl/server';
import { CalendarClient } from '../calendar/CalendarClient';

export default async function CalendarsAliasPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <CalendarClient />;
}
