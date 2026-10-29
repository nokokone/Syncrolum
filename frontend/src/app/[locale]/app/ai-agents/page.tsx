import { setRequestLocale } from 'next-intl/server';
import { FeaturePage } from '@/components/app/FeaturePage';
import { Sparkles } from 'lucide-react';

export default async function AIAgentsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <FeaturePage
      title="Agents IA"
      tagline="Déployez des assistants IA qui qualifient vos leads, répondent aux questions fréquentes, prennent des rendez-vous, et apprennent de votre base de connaissance."
      icon={<Sparkles className="h-7 w-7" />}
      gradient="from-violet-500 to-fuchsia-600"
      features={[
        {
          title: 'Agent conversationnel',
          description: 'Chatbot entraîné sur vos documents. Répond en français comme en anglais.',
        },
        {
          title: 'Qualification de lead',
          description: "L'agent pose les bonnes questions et attribue un score au contact entrant.",
        },
        {
          title: 'Prise de rendez-vous',
          description:
            "L'IA propose des créneaux disponibles et crée le RDV dans votre calendrier.",
        },
        {
          title: 'Base de connaissance',
          description: "Uploadez vos PDF, FAQ, politiques. L'IA s'en sert comme contexte.",
        },
        {
          title: 'Voix & téléphone',
          description: 'Agent vocal pour prendre les appels entrants, filtrer et router.',
        },
        {
          title: 'Supervision humaine',
          description: 'Vous voyez chaque conversation, reprenez la main à tout moment.',
        },
      ]}
      primaryCta={{ label: "Rejoindre la liste d'attente", href: '/app/launchpad' }}
      statusBadge="Beta privée"
    />
  );
}
