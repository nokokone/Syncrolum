import { setRequestLocale } from 'next-intl/server';
import { FeaturePage } from '@/components/app/FeaturePage';
import { BookOpen } from 'lucide-react';

export default async function MembershipsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <FeaturePage
      title="Memberships & Formations"
      tagline="Vendez vos cours, programmes d'accompagnement et contenus premium. Portail membre inclus, paiement récurrent géré, protection des contenus."
      icon={<BookOpen className="h-7 w-7" />}
      gradient="from-purple-500 to-pink-600"
      features={[
        {
          title: 'Portail membre',
          description:
            'Vos clients se connectent et accèdent à leurs cours depuis une interface dédiée.',
        },
        {
          title: 'Vidéos protégées',
          description:
            'Hébergement vidéo intégré avec protection anti-téléchargement et watermark.',
        },
        {
          title: 'Modules & chapitres',
          description: 'Structurez votre contenu, débloquez les modules au rythme choisi.',
        },
        {
          title: 'Quiz & certificats',
          description: 'Validez les acquis et délivrez un certificat PDF à la complétion.',
        },
        {
          title: 'Paiement récurrent',
          description: 'Mensuel, annuel, à vie. Essais gratuits, upsells, cross-sells.',
        },
        {
          title: 'Communauté',
          description: 'Forum intégré pour que vos membres interagissent et apprennent ensemble.',
        },
      ]}
      secondaryCta={{ label: 'Voir les campagnes', href: '/app/campaigns' }}
      statusBadge="En construction"
    />
  );
}
