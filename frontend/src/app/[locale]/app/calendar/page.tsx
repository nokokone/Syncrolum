import { setRequestLocale, getTranslations } from 'next-intl/server';
import { ComingSoon } from '@/components/app/ComingSoon';

export default async function CalendarPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('app.nav');
  return (
    <ComingSoon
      title={t('calendar')}
      subtitle="Prise de rendez-vous et synchronisation Google/Outlook."
      featureName="Calendrier"
    />
  );
}
