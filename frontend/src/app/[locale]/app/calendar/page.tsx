import { setRequestLocale } from 'next-intl/server';
import { CalendarClient } from './CalendarClient';

export default async function CalendarPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CalendarClient />;
}
