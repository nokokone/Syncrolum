import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/syncrolum/current-user';
import { SetupPage } from '@/components/app/SetupPage';
import { Sparkles } from 'lucide-react';

export default async function AIStudioPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  return (
    <SetupPage
      icon={<Sparkles className="h-7 w-7" />}
      gradientFrom="from-fuchsia-500"
      gradientTo="to-purple-700"
      title="AI Studio"
      tagline="Construction par prompt : décrivez une page, un quiz, un chatbot ou un workflow — l'IA le génère. Nécessite une clé OpenAI ou Anthropic."
      providerName="OpenAI / Anthropic"
      providerDocsHref="https://platform.openai.com/docs"
      envVars={[
        {
          key: 'OPENAI_API_KEY',
          present: !!process.env.OPENAI_API_KEY,
          purpose: 'Clé pour appeler GPT-4o. Utilisée pour Ask AI, génération de sites, chatbots.',
        },
        {
          key: 'ANTHROPIC_API_KEY',
          present: !!process.env.ANTHROPIC_API_KEY,
          purpose: "Alternative : clé Claude pour les tâches de rédaction longue et d'analyse.",
        },
      ]}
      capabilities={[
        {
          title: 'Ask AI',
          description:
            "Décrivez votre entreprise, l'IA crée pipelines, formulaires, templates emails et un calendrier éditorial.",
        },
        {
          title: 'Génération de pages',
          description:
            'Dites "Crée un quiz funnel pour un cabinet comptable" et récupérez une page prête à publier.',
        },
        {
          title: 'Conversation AI',
          description:
            'Chatbot omnicanal (SMS, Instagram, Messenger, site) entraîné sur vos pages et documents.',
        },
        {
          title: 'Review AI',
          description:
            'Réponses automatiques personnalisées aux avis Google positifs ; alertes sur les avis négatifs.',
        },
        {
          title: 'Workflow par description',
          description:
            'Décrivez une automatisation (ex: "relance en 3 touches sur 24h") et le moteur la construit.',
        },
      ]}
    />
  );
}
