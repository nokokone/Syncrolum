import { setRequestLocale, getTranslations } from 'next-intl/server';
import { ComingSoon } from '@/components/app/ComingSoon';

export default async function TasksPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('app.nav');
  return (
    <ComingSoon
      title={t('tasks')}
      subtitle="Suivez vos relances et rappels sans en oublier."
      featureName="Tâches"
    />
  );
}
