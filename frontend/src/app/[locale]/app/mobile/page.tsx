import { setRequestLocale } from 'next-intl/server';
import { FeaturePage } from '@/components/app/FeaturePage';
import { Smartphone } from 'lucide-react';

export default async function MobileAppPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <FeaturePage
      title="Application mobile"
      tagline="Emportez Syncrolum partout. iOS et Android natifs : CRM, pipeline, calendrier, notifications push, mode hors-ligne."
      icon={<Smartphone className="h-7 w-7" />}
      gradient="from-slate-700 to-slate-900"
      features={[
        {
          title: 'CRM mobile',
          description:
            'Vos contacts et deals accessibles en déplacement, synchronisés en temps réel.',
        },
        {
          title: 'Notifications push',
          description: "Nouveau lead, tâche en retard, deal gagné — recevez l'info instantanément.",
        },
        {
          title: 'Appels & SMS natifs',
          description: 'Déclenchez un appel ou SMS depuis une fiche contact en 1 clic.',
        },
        {
          title: 'Mode hors-ligne',
          description: 'Consultez et modifiez vos contacts même sans internet. Sync au retour.',
        },
        {
          title: 'Scan de carte',
          description: 'Photographiez une carte de visite, le contact est créé automatiquement.',
        },
        {
          title: 'Géolocalisation',
          description: 'Clients proches, trajets, feuilles de route commerciale.',
        },
      ]}
      statusBadge="En conception"
    />
  );
}
