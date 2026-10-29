import { setRequestLocale } from 'next-intl/server';
import { FeaturePage } from '@/components/app/FeaturePage';
import { Home } from 'lucide-react';

export default async function PropertiesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <FeaturePage
      title="Biens & Propriétés"
      tagline="Pour les agences immobilières : gérez vos biens, visites, acquéreurs et vendeurs dans un workflow dédié, connecté à votre CRM Syncrolum."
      icon={<Home className="h-7 w-7" />}
      gradient="from-emerald-500 to-teal-600"
      features={[
        {
          title: 'Catalogue de biens',
          description: 'Appartements, maisons, terrains, commerces. Photos, plans, prix, DPE.',
        },
        {
          title: 'Matching acquéreur',
          description:
            'Chaque nouvelle demande acquéreur est automatiquement matchée aux biens pertinents.',
        },
        {
          title: 'Agenda visites',
          description: 'Planifiez les visites, envoyez les rappels, suivez les retours clients.',
        },
        {
          title: 'Mandats & contrats',
          description: 'Signatures électroniques, archivage, suivi des mandats exclusifs.',
        },
        {
          title: 'Publication multi-portails',
          description: "Diffusion automatique sur SeLoger, Leboncoin, Bien'ici, Logic-Immo.",
        },
        {
          title: 'Reporting agence',
          description: 'Honoraires encaissés, délai moyen de vente, performance par agent.',
        },
      ]}
      secondaryCta={{ label: 'Voir mes contacts', href: '/app/contacts' }}
      statusBadge="Module vertical — à activer"
    />
  );
}
