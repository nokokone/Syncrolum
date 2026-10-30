// Pre-built landing-page templates for the Sites builder.
// A template defines one or more pages with pre-filled blocks the user can
// then edit from the admin. Picking a template at site-creation time
// replaces the default single-page bootstrap in POST /api/syncrolum/sites.
//
// Adding a template:
//   1. Append an entry here with a stable `id`.
//   2. Reference the template from the "New site" picker UI.
//   3. The API resolves `templateId` -> this record and uses `pages` as-is.

import type { Block } from './site-blocks';

export type SiteTemplate = {
  id: string;
  name: string;
  tagline: string;
  // Short icon slug (lucide name) rendered in the picker. Kept here instead
  // of a React element so this file stays safe to import from server routes.
  icon: 'briefcase' | 'storefront' | 'utensils' | 'graduation-cap' | 'palette' | 'rocket';
  pages: Array<{
    title: string;
    slug: string;
    blocks: Block[];
  }>;
};

export const SITE_TEMPLATES: SiteTemplate[] = [
  {
    id: 'blank',
    name: 'Page vierge',
    tagline: 'Un hero + 3 atouts + CTA. Repartez de zéro.',
    icon: 'rocket',
    pages: [
      {
        title: 'Accueil',
        slug: 'accueil',
        blocks: [
          {
            kind: 'hero',
            title: 'Un titre percutant',
            subtitle: 'Décrivez votre offre en une phrase.',
            ctaLabel: 'Commencer',
            ctaHref: '#contact',
          },
          {
            kind: 'features',
            title: 'Nos atouts',
            items: [
              { title: 'Rapide', body: 'Lorem ipsum dolor sit amet.' },
              { title: 'Fiable', body: 'Consectetur adipiscing elit.' },
              { title: 'Pensé pour vous', body: 'Sed do eiusmod tempor.' },
            ],
          },
          {
            kind: 'cta',
            title: 'Prêt à démarrer ?',
            subtitle: 'Essai gratuit, sans carte bancaire.',
            buttonLabel: 'Commencer',
            buttonHref: '#',
          },
        ],
      },
    ],
  },
  {
    id: 'consultant',
    name: 'Consultant indépendant',
    tagline: 'Vendez vos prestations : hero, services, process, réservation.',
    icon: 'briefcase',
    pages: [
      {
        title: 'Accueil',
        slug: 'accueil',
        blocks: [
          {
            kind: 'hero',
            title: 'Je vous aide à faire décoller votre activité',
            subtitle:
              'Consultant spécialisé en stratégie digitale pour les TPE/PME. 10 ans d’expérience, 150+ projets livrés.',
            ctaLabel: 'Réserver un appel découverte',
            ctaHref: '#rdv',
          },
          {
            kind: 'markdown',
            body: '## Pourquoi me choisir ?\n\nParce que vous n’avez pas besoin d’un énième "expert" qui promet la lune. Vous avez besoin de **résultats mesurables** sur votre chiffre d’affaires.\n\nMa méthode est simple : _audit, plan d’action, exécution côte à côte avec vos équipes_.',
          },
          {
            kind: 'features',
            title: 'Mes 3 offres',
            subtitle: 'Choisissez le niveau d’accompagnement qui correspond à votre situation.',
            items: [
              {
                title: 'Audit express — 1 jour',
                body: 'Diagnostic complet de votre marketing. Plan d’action priorisé en 20 pages.',
              },
              {
                title: 'Accompagnement — 3 mois',
                body: 'Mise en place des quick wins. 2 appels/semaine, Slack dédié, livrables chaque sprint.',
              },
              {
                title: 'Direction externalisée — 6 mois+',
                body: 'Je deviens votre CMO par intérim : équipe, outils, reporting, budget.',
              },
            ],
          },
          {
            kind: 'features',
            title: 'Ce que mes clients disent',
            items: [
              {
                title: '"+40 % de leads en 3 mois"',
                body: 'Sarah K., CEO d’une agence immobilière à Dakar.',
              },
              {
                title: '"Mes équipes savent enfin où elles vont"',
                body: 'Mamadou S., directeur commercial d’une SaaS B2B.',
              },
              {
                title: '"Un ROI x4 sur mes publicités"',
                body: 'Awa D., fondatrice d’une marque e-commerce.',
              },
            ],
          },
          {
            kind: 'cta',
            title: 'Réservons 30 minutes',
            subtitle:
              'Appel gratuit, sans engagement. On regarde ensemble si on peut travailler ensemble.',
            buttonLabel: 'Prendre rendez-vous',
            buttonHref: '#rdv',
          },
        ],
      },
      {
        title: 'À propos',
        slug: 'a-propos',
        blocks: [
          {
            kind: 'hero',
            title: 'Qui suis-je ?',
            subtitle: 'Mon parcours, mes convictions, ma façon de travailler.',
          },
          {
            kind: 'markdown',
            body: '## Parcours\n\n- **2015-2019** : growth lead dans une scale-up à Paris.\n- **2019-2022** : head of marketing dans une fintech africaine (3 pays).\n- **2022-aujourd’hui** : consultant indépendant basé à Dakar.\n\n## Ma conviction\n\nLa plupart des entreprises n’ont pas besoin de "faire plus". Elles ont besoin de **mieux faire ce qui marche déjà**. C’est ce qu’on va faire ensemble.',
          },
        ],
      },
    ],
  },
  {
    id: 'agency',
    name: 'Agence / Studio',
    tagline: 'Vitrine portfolio, services, équipe, contact — pour agences digitales.',
    icon: 'palette',
    pages: [
      {
        title: 'Accueil',
        slug: 'accueil',
        blocks: [
          {
            kind: 'hero',
            title: 'Nous construisons des marques qui marquent',
            subtitle:
              'Agence créative. Identité, sites web, campagnes. Pour les entreprises qui veulent sortir du moule.',
            ctaLabel: 'Voir notre travail',
            ctaHref: '#portfolio',
          },
          {
            kind: 'features',
            title: 'Ce qu’on fait',
            items: [
              {
                title: 'Identité de marque',
                body: 'Logo, charte, ton de voix, lignes directrices visuelles complètes.',
              },
              {
                title: 'Design & développement web',
                body: 'Sites vitrine, e-commerce, applications sur-mesure.',
              },
              {
                title: 'Campagnes & contenu',
                body: 'Social, pub, vidéo, motion design. On raconte votre histoire.',
              },
            ],
          },
          {
            kind: 'markdown',
            body: '## Nos derniers projets\n\n- **Marque X** — Rebranding complet + nouveau site. Résultat : +60 % de temps passé sur la page d’accueil.\n- **App Y** — Design + développement d’une app mobile de livraison. 10 000 téléchargements en 3 mois.\n- **Marque Z** — Campagne vidéo pour le lancement. 2M de vues organiques.',
          },
          {
            kind: 'cta',
            title: 'Un projet en tête ?',
            subtitle: 'Dites-nous tout. On vous répond sous 24h ouvrées.',
            buttonLabel: 'Démarrer la conversation',
            buttonHref: '#contact',
          },
        ],
      },
    ],
  },
  {
    id: 'restaurant',
    name: 'Restaurant / Café',
    tagline: 'Menu, horaires, réservation, localisation.',
    icon: 'utensils',
    pages: [
      {
        title: 'Accueil',
        slug: 'accueil',
        blocks: [
          {
            kind: 'hero',
            title: 'La cuisine qui vous rappelle la maison',
            subtitle:
              'Restaurant familial au cœur de la ville. Produits frais, recettes authentiques, service chaleureux.',
            ctaLabel: 'Réserver une table',
            ctaHref: '#reservation',
          },
          {
            kind: 'features',
            title: 'Notre carte',
            subtitle: 'Changée toutes les semaines, selon le marché.',
            items: [
              { title: 'Entrées — 2 500 à 4 000 F', body: 'Fraîches, de saison, à partager.' },
              {
                title: 'Plats — 5 000 à 9 500 F',
                body: 'Signature maison + classiques revisités.',
              },
              { title: 'Desserts — 2 000 à 3 500 F', body: 'Faits maison, chaque jour.' },
            ],
          },
          {
            kind: 'markdown',
            body: '## Horaires\n\n- **Lundi — Vendredi** : 12h00 — 15h00 / 19h00 — 23h00\n- **Samedi** : 12h00 — 00h00\n- **Dimanche** : fermé\n\n## Où nous trouver\n\n123 Avenue de la Liberté, Dakar — Face à la Place de l’Indépendance.\n\nTel : +221 33 123 45 67',
          },
          {
            kind: 'cta',
            title: 'Réservez votre table',
            subtitle: 'Groupes de 6+ : appelez-nous directement.',
            buttonLabel: 'Réserver en ligne',
            buttonHref: '#reservation',
          },
        ],
      },
    ],
  },
  {
    id: 'coach',
    name: 'Coach / Formateur',
    tagline: 'Programmes, témoignages, appel découverte.',
    icon: 'graduation-cap',
    pages: [
      {
        title: 'Accueil',
        slug: 'accueil',
        blocks: [
          {
            kind: 'hero',
            title: 'Transformez votre vie en 90 jours',
            subtitle:
              'Coach certifiée. J’accompagne les entrepreneurs et dirigeants vers la clarté, la performance et le mieux-être.',
            ctaLabel: 'Réserver mon appel offert',
            ctaHref: '#appel',
          },
          {
            kind: 'markdown',
            body: '## Ma méthode\n\n**Trois piliers**, un seul objectif : votre épanouissement.\n\n1. **Clarté** — on identifie ce qui compte vraiment pour vous.\n2. **Alignement** — on supprime ce qui vous retient.\n3. **Action** — on met en place un plan concret, mesurable.',
          },
          {
            kind: 'features',
            title: 'Mes programmes',
            items: [
              {
                title: 'Clarté — 1 mois',
                body: '4 séances pour sortir de la confusion. Idéal pour amorcer un changement.',
              },
              {
                title: 'Transformation — 3 mois',
                body: '12 séances + accompagnement WhatsApp. Pour les changements profonds.',
              },
              {
                title: 'Mentorat annuel',
                body: 'Un partenaire à vos côtés toute l’année. Pour les dirigeants exigeants.',
              },
            ],
          },
          {
            kind: 'features',
            title: 'Ce que mes clientes disent',
            items: [
              {
                title: '"J’ai doublé mon chiffre"',
                body: 'Fatou, entrepreneure dans la cosmétique naturelle.',
              },
              {
                title: '"J’ai arrêté de m’éparpiller"',
                body: 'Awa, consultante en RH.',
              },
              {
                title: '"J’ai retrouvé le sommeil"',
                body: 'Marie, directrice d’une PME.',
              },
            ],
          },
          {
            kind: 'cta',
            title: 'On en parle ?',
            subtitle:
              'Un appel de 30 minutes, offert, pour voir si mon accompagnement vous correspond.',
            buttonLabel: 'Réserver mon appel',
            buttonHref: '#appel',
          },
        ],
      },
    ],
  },
  {
    id: 'shop',
    name: 'Boutique en ligne',
    tagline: 'Vitrine produits, histoire de marque, livraison, formulaire commande.',
    icon: 'storefront',
    pages: [
      {
        title: 'Accueil',
        slug: 'accueil',
        blocks: [
          {
            kind: 'hero',
            title: 'Vos essentiels, livrés chez vous',
            subtitle:
              'Produits locaux, qualité premium, livraison 24h. Soutenez les artisans de chez vous.',
            ctaLabel: 'Découvrir la collection',
            ctaHref: '#collection',
          },
          {
            kind: 'features',
            title: 'Pourquoi nous',
            items: [
              {
                title: '100 % local',
                body: 'Chaque produit est fabriqué par un artisan de la région.',
              },
              {
                title: 'Livraison 24h',
                body: 'Partout en ville, gratuite dès 25 000 F d’achat.',
              },
              {
                title: 'Retour facile',
                body: '14 jours pour changer d’avis, sans question.',
              },
            ],
          },
          {
            kind: 'markdown',
            body: '## Notre histoire\n\nNous sommes nés en 2023 d’un constat simple : les meilleurs produits de notre région restaient inconnus. Alors nous avons créé la **plus grande vitrine en ligne** de l’artisanat local, pour que chacun puisse acheter beau, utile, et éthique.\n\nAujourd’hui, nous travaillons avec plus de **80 artisans** et livrons **500 commandes par semaine**.',
          },
          {
            kind: 'cta',
            title: 'Besoin d’aide pour choisir ?',
            subtitle: 'Notre équipe est disponible 7j/7 sur WhatsApp.',
            buttonLabel: 'Nous écrire',
            buttonHref: '#contact',
          },
        ],
      },
    ],
  },
];

export function getTemplate(id: string): SiteTemplate | null {
  return SITE_TEMPLATES.find((t) => t.id === id) ?? null;
}
