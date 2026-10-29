import { setRequestLocale } from 'next-intl/server';
import { FeaturePage } from '@/components/app/FeaturePage';
import { Package } from 'lucide-react';

export default async function MarketplacePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <FeaturePage
      title="App Marketplace"
      tagline="Connectez Syncrolum à vos outils favoris : Stripe, Google Workspace, Slack, Make, Zapier, HubSpot, Salesforce, Twilio, etc. Catalogue d'intégrations officielles et communautaires."
      icon={<Package className="h-7 w-7" />}
      gradient="from-sky-500 to-cyan-600"
      features={[
        {
          title: 'Intégrations officielles',
          description:
            'Stripe, Google Workspace, Microsoft 365, Slack, Twilio, Resend, Cloudinary, Mailchimp.',
        },
        {
          title: 'Zapier / Make',
          description: 'Connectez Syncrolum à 5000+ applications via Zapier ou Make en no-code.',
        },
        {
          title: 'Webhooks',
          description: 'Déclenchez vos propres endpoints à chaque événement Syncrolum.',
        },
        {
          title: 'API REST publique',
          description: 'Automatisez tout depuis votre code. Documentation OpenAPI complète.',
        },
        {
          title: 'Apps communautaires',
          description: 'Développez votre propre app Syncrolum et publiez-la sur le marketplace.',
        },
        {
          title: 'Sign in with Syncrolum',
          description: 'OAuth 2.0 : permettez à des apps tierces de se connecter avec Syncrolum.',
        },
      ]}
      statusBadge="En construction"
    />
  );
}
