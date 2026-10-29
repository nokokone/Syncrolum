import { setRequestLocale, getTranslations } from 'next-intl/server';
import { ComingSoon } from '@/components/app/ComingSoon';

export default async function ReportsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('app.nav');
  return (
    <ComingSoon
      title={t('reports')}
      subtitle="Tableaux de bord personnalisables et export."
      featureName="Rapports"
    />
  );
}
