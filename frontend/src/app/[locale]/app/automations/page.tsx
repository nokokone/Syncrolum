import { setRequestLocale } from 'next-intl/server';
import { FeaturePage } from '@/components/app/FeaturePage';
import { Zap } from 'lucide-react';

export default async function AutomationsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <FeaturePage
      title="Automatisations"
      tagline="Construisez des workflows qui réagissent aux actions de vos contacts : relances automatiques, séquences d'onboarding, nurturing. Déclenchez emails, SMS, WhatsApp et tâches depuis un seul éditeur visuel."
      icon={<Zap className="h-7 w-7" />}
      gradient="from-amber-500 to-orange-600"
      features={[
        {
          title: 'Déclencheurs',
          description:
            'Nouveau contact, soumission de formulaire, deal gagné, tag ajouté, date anniversaire…',
        },
        {
          title: 'Actions',
          description:
            'Envoyer un email, créer une tâche, ajouter un tag, mettre à jour une étape, déclencher un webhook.',
        },
        {
          title: 'Conditions',
          description: 'Branches "si/alors", attentes, segments. Logique visuelle sans code.',
        },
        {
          title: 'Templates',
          description:
            "Modèles prêts à l'emploi : séquence de bienvenue, panier abandonné, suivi commercial.",
        },
        {
          title: 'A/B testing',
          description:
            "Testez deux variantes d'une séquence pour identifier celle qui convertit le mieux.",
        },
        {
          title: 'Analytics',
          description: "Taux d'ouverture, de clic et de conversion par étape.",
        },
      ]}
      secondaryCta={{ label: 'Suivre la roadmap', href: '/app/launchpad' }}
      statusBadge="Prochaine release"
    />
  );
}
