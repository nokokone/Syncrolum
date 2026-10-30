import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/syncrolum/current-user';
import { SetupPage } from '@/components/app/SetupPage';
import { Building2 } from 'lucide-react';

export default async function AgencyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  return (
    <SetupPage
      icon={<Building2 className="h-7 w-7" />}
      gradientFrom="from-indigo-500"
      gradientTo="to-blue-700"
      title="Mode Agence (White-label)"
      tagline="Transformez Syncrolum en votre propre SaaS. Créez un sous-compte par client, personnalisez logo + domaine, revendez l'accès."
      providerName="Syncrolum"
      envVars={[
        {
          key: 'AGENCY_MODE_ENABLED',
          present: process.env.AGENCY_MODE_ENABLED === 'true',
          purpose: "Flag global activant l'architecture multi-tenant.",
        },
        {
          key: 'AGENCY_BASE_DOMAIN',
          present: !!process.env.AGENCY_BASE_DOMAIN,
          purpose:
            "Domaine racine de vos sous-comptes (ex: 'portals.mon-agence.com' pour générer client1.portals.mon-agence.com).",
        },
      ]}
      capabilities={[
        {
          title: 'Sous-comptes illimités',
          description:
            'Chaque client a son propre espace isolé : CRM, pipeline, sites, automatisations.',
        },
        {
          title: 'Marque blanche',
          description:
            "Appliquez votre logo, vos couleurs, votre nom. Vos clients ne voient jamais 'Syncrolum'.",
        },
        {
          title: 'Domaine personnalisé',
          description: "Hébergez l'app sous votre propre URL avec SSL automatique.",
        },
        {
          title: 'Snapshots déployés en masse',
          description:
            'Créez une config parfaite, dupliquez-la en un clic sur chaque nouveau sous-compte.',
        },
        {
          title: 'Facturation unifiée',
          description:
            'Vous facturez vos clients, Syncrolum vous facture un prix de gros par sous-compte.',
        },
        {
          title: 'Permissions par rôle',
          description:
            'Vos membres accèdent à tous les sous-comptes ; vos clients voient uniquement le leur.',
        },
      ]}
    />
  );
}
