import { setRequestLocale } from 'next-intl/server';
import { FeaturePage } from '@/components/app/FeaturePage';
import { Star } from 'lucide-react';

export default async function ReputationPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <FeaturePage
      title="Réputation en ligne"
      tagline="Gérez vos avis Google, Facebook, Trustpilot. Automatisez les demandes d'avis après chaque vente et répondez depuis un seul endroit."
      icon={<Star className="h-7 w-7" />}
      gradient="from-yellow-500 to-amber-600"
      features={[
        {
          title: 'Demandes automatiques',
          description: 'Déclenchez un email ou SMS à chaque deal gagné pour demander un avis.',
        },
        {
          title: 'Multi-plateformes',
          description: 'Google Business Profile, Facebook, Trustpilot, Yelp — centralisés ici.',
        },
        {
          title: 'Alertes avis négatifs',
          description: 'Notification instantanée + flux de réponse privé avant publication.',
        },
        {
          title: 'Widget site web',
          description: 'Affichez vos meilleurs avis sur votre site, en 1 ligne de code.',
        },
        {
          title: 'Rapports',
          description: 'Évolution de votre score, mots-clés fréquents, benchmark concurrents.',
        },
        {
          title: 'Modération IA',
          description: "Suggestion de réponses par IA, ton ajusté selon la nature de l'avis.",
        },
      ]}
      statusBadge="En construction"
    />
  );
}
