import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/syncrolum/current-user';
import { SetupPage } from '@/components/app/SetupPage';
import { Target } from 'lucide-react';

export default async function AdManagerPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  return (
    <SetupPage
      icon={<Target className="h-7 w-7" />}
      gradientFrom="from-rose-400"
      gradientTo="to-pink-700"
      title="Ad Manager"
      tagline="Lancer et piloter vos campagnes Meta Ads et Google Ads depuis Syncrolum. Lie dépenses à conversions dans votre CRM."
      providerName="Meta / Google Ads"
      providerDocsHref="https://developers.facebook.com/docs/marketing-apis"
      envVars={[
        {
          key: 'META_ACCESS_TOKEN',
          present: !!process.env.META_ACCESS_TOKEN,
          purpose: 'Access token Meta Marketing API (long-lived).',
        },
        {
          key: 'META_AD_ACCOUNT_ID',
          present: !!process.env.META_AD_ACCOUNT_ID,
          purpose: 'Ad Account ID Meta (format act_XXXXXXXXXX).',
        },
        {
          key: 'GOOGLE_ADS_CUSTOMER_ID',
          present: !!process.env.GOOGLE_ADS_CUSTOMER_ID,
          purpose: 'Customer ID Google Ads (format 123-456-7890).',
        },
        {
          key: 'GOOGLE_ADS_DEVELOPER_TOKEN',
          present: !!process.env.GOOGLE_ADS_DEVELOPER_TOKEN,
          purpose: "Developer token pour l'API Google Ads.",
        },
      ]}
      capabilities={[
        {
          title: 'Lancement de campagnes',
          description:
            'Créez une campagne Meta ou Google depuis un template, choisissez audience et budget.',
        },
        {
          title: 'Rapports unifiés',
          description:
            'Dépenses Meta + Google agrégées par source, croisées avec les conversions CRM.',
        },
        {
          title: 'Cost per lead/conversion',
          description:
            'CPC, CPL, CAC calculés automatiquement à partir des deals gagnés attribués à chaque source.',
        },
        {
          title: 'Pause automatique',
          description:
            'Règles de type "si CAC > 100€ alors mettre en pause" déclenchées depuis les Automatisations.',
        },
        {
          title: 'A/B testing',
          description:
            'Lance plusieurs variantes de créatifs, déclare un gagnant au bout de N jours.',
        },
      ]}
    />
  );
}
