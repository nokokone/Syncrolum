import { setRequestLocale } from 'next-intl/server';
import { FeaturePage } from '@/components/app/FeaturePage';
import { Globe2 } from 'lucide-react';

export default async function SitesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <FeaturePage
      title="Sites & Landing Pages"
      tagline="Construisez vos pages de vente, de capture et vos mini-sites sans code. Chaque formulaire se connecte directement à votre CRM Syncrolum."
      icon={<Globe2 className="h-7 w-7" />}
      gradient="from-brand-500 to-indigo-600"
      features={[
        {
          title: 'Éditeur visuel',
          description: 'Glissez-déposez sections, images et formulaires. Mobile-first par défaut.',
        },
        {
          title: 'Templates convertisseurs',
          description:
            'Dizaines de modèles optimisés pour la capture de leads et la vente directe.',
        },
        {
          title: 'Domaines personnalisés',
          description: 'Branchez votre domaine (votre-site.com) via DNS. HTTPS automatique.',
        },
        {
          title: 'SEO prêt',
          description: 'Meta tags, Open Graph, sitemap généré. Score Core Web Vitals optimisé.',
        },
        {
          title: 'A/B testing',
          description: "Testez deux versions d'une landing page pour maximiser la conversion.",
        },
        {
          title: 'Pixels & tracking',
          description:
            'Google Analytics, Meta Pixel, TikTok, GA4 — en 1 clic sans toucher au code.',
        },
      ]}
      secondaryCta={{ label: 'Créer un formulaire', href: '/app/forms' }}
      statusBadge="En construction"
    />
  );
}
