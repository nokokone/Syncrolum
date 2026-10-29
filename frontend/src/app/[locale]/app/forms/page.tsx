import { setRequestLocale, getTranslations } from 'next-intl/server';
import { ComingSoon } from '@/components/app/ComingSoon';

export default async function FormsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('app.nav');
  return (
    <ComingSoon
      title={t('forms')}
      subtitle="Créez des formulaires et pages de capture sans code."
      featureName="Formulaires"
    />
  );
}
