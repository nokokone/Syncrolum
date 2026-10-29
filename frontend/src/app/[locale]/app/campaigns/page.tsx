import { setRequestLocale, getTranslations } from 'next-intl/server';
import { ComingSoon } from '@/components/app/ComingSoon';

export default async function CampaignsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('app.nav');
  return (
    <ComingSoon
      title={t('campaigns')}
      subtitle="Email, SMS et WhatsApp — automatisez vos séquences."
      featureName="Campagnes"
    />
  );
}
