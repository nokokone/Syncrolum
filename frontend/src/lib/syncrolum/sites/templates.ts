import type { PageContentTree, BuilderSection, FunnelAiInput } from './types';

/**
 * Crée un ID unique pour les blocs du Page Builder
 */
export function createBlockId(prefix = 'blk'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Résout les variables de fusion {{ custom_values.* }} et {{ contact.* }}
 */
export function resolveCustomValues(
  text: string,
  variables: Record<string, string | number | undefined> = {},
): string {
  if (!text || typeof text !== 'string') return '';
  return text.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_, key) => {
    const val = variables[key];
    if (val !== undefined && val !== null) return String(val);
    if (key === 'current_year') return String(new Date().getFullYear());
    return `{{ ${key} }}`;
  });
}

/**
 * Section Héros par défaut
 */
export function createHeroSection(
  title: string,
  subtitle: string,
  ctaText = 'Commencer maintenant',
): BuilderSection {
  return {
    id: createBlockId('sec'),
    name: 'Section Héros',
    width: 'wide',
    backgroundType: 'color',
    backgroundColor: '#ffffff',
    paddingY: 'xl',
    rows: [
      {
        id: createBlockId('row'),
        columnsCount: 1,
        columns: [
          {
            id: createBlockId('col'),
            width: 12,
            elements: [
              {
                id: createBlockId('el'),
                type: 'badge',
                content: '✨ Offre Exclusive Syncrolum',
                props: { align: 'center', color: '#0d9488' },
              },
              {
                id: createBlockId('el'),
                type: 'heading',
                content: title,
                props: {
                  align: 'center',
                  fontSize: 'text-4xl',
                  fontWeight: 'extrabold',
                  color: '#0f172a',
                },
              },
              {
                id: createBlockId('el'),
                type: 'subheading',
                content: subtitle,
                props: { align: 'center', fontSize: 'text-lg', color: '#64748b' },
              },
              {
                id: createBlockId('el'),
                type: 'button',
                content: ctaText,
                props: {
                  align: 'center',
                  buttonStyle: 'primary',
                  buttonAction: 'link',
                  buttonLink: '#order',
                  color: '#0d9488',
                },
              },
            ],
          },
        ],
      },
    ],
  };
}

/**
 * Section Bénéfices / Fonctionnalités
 */
export function createFeaturesSection(
  features: Array<{ title: string; desc: string }>,
): BuilderSection {
  return {
    id: createBlockId('sec'),
    name: 'Bénéfices Clés',
    width: 'wide',
    backgroundType: 'color',
    backgroundColor: '#f8fafc',
    paddingY: 'lg',
    rows: [
      {
        id: createBlockId('row'),
        columnsCount: Math.min(features.length, 3) as 1 | 2 | 3,
        columns: features.slice(0, 3).map((f) => ({
          id: createBlockId('col'),
          width: 4,
          elements: [
            {
              id: createBlockId('el'),
              type: 'heading',
              content: f.title,
              props: { fontSize: 'text-xl', fontWeight: 'bold', color: '#0f172a', align: 'left' },
            },
            {
              id: createBlockId('el'),
              type: 'paragraph',
              content: f.desc,
              props: { fontSize: 'text-sm', color: '#64748b', align: 'left' },
            },
          ],
        })),
      },
    ],
  };
}

/**
 * Section Produits Catalogue
 */
export function createProductsSection(title = 'Nos Packs & Produits'): BuilderSection {
  return {
    id: createBlockId('sec'),
    name: 'Catalogue de Produits',
    width: 'wide',
    backgroundType: 'color',
    backgroundColor: '#ffffff',
    paddingY: 'lg',
    rows: [
      {
        id: createBlockId('row'),
        columnsCount: 1,
        columns: [
          {
            id: createBlockId('col'),
            width: 12,
            elements: [
              {
                id: createBlockId('el'),
                type: 'heading',
                content: title,
                props: { align: 'center', fontSize: 'text-3xl', fontWeight: 'bold' },
              },
              {
                id: createBlockId('el'),
                type: 'products_list',
                content: 'Grille synchronisée avec le catalogue Paiements',
                props: { align: 'center' },
              },
            ],
          },
        ],
      },
    ],
  };
}

/**
 * Section Confirmation / Remerciements
 */
export function createThankYouSection(businessName: string): BuilderSection {
  return {
    id: createBlockId('sec'),
    name: 'Section Confirmation',
    width: 'medium',
    backgroundType: 'color',
    backgroundColor: '#ffffff',
    paddingY: 'xl',
    rows: [
      {
        id: createBlockId('row'),
        columnsCount: 1,
        columns: [
          {
            id: createBlockId('col'),
            width: 12,
            elements: [
              {
                id: createBlockId('el'),
                type: 'heading',
                content: '🎉 Félicitations et Bienvenue !',
                props: {
                  align: 'center',
                  fontSize: 'text-3xl',
                  fontWeight: 'extrabold',
                  color: '#0d9488',
                },
              },
              {
                id: createBlockId('el'),
                type: 'paragraph',
                content: `Votre commande / inscription auprès de ${businessName} a été enregistrée avec succès. Un email récapitulatif vous a été envoyé.`,
                props: { align: 'center', fontSize: 'text-base', color: '#334155' },
              },
              {
                id: createBlockId('el'),
                type: 'button',
                content: 'Accéder à mon espace membre',
                props: {
                  align: 'center',
                  buttonStyle: 'primary',
                  buttonAction: 'link',
                  buttonLink: '/app',
                  color: '#0d9488',
                },
              },
            ],
          },
        ],
      },
    ],
  };
}

/**
 * Générateur Funnel AI (Structure de 3 étapes : Offre, Réservation/Commande, Merci)
 */
export function generateFunnelAiStructure(input: FunnelAiInput) {
  const { businessName, industry, goal } = input;

  const page1Content: PageContentTree = {
    version: 2,
    sections: [
      createHeroSection(
        `Développez votre succès avec ${businessName}`,
        `La solution leader en ${industry} pour ${goal}. Conçu pour maximiser vos résultats rapidement et simplement.`,
        'Découvrir notre offre',
      ),
      createFeaturesSection([
        {
          title: 'Accélération Immédiate',
          desc: 'Méthodologie éprouvée pour transformer vos prospects en clients fidèles sans complexité.',
        },
        {
          title: 'Automatisation & IA',
          desc: 'Gagnez un temps précieux grâce au suivi omnicanal intelligent WhatsApp et Email.',
        },
        {
          title: 'Support & Accompagnement',
          desc: 'Une équipe dédiée et des ressources complètes à chaque étape de votre croissance.',
        },
      ]),
      createProductsSection(`Nos offres adaptées à votre activité`),
    ],
  };

  const page2Content: PageContentTree = {
    version: 2,
    sections: [
      createHeroSection(
        `Finalisez votre inscription — ${businessName}`,
        `Validez vos informations ci-dessous pour sécuriser votre accès immédiat.`,
        'Confirmer ma commande',
      ),
      {
        id: createBlockId('sec'),
        name: 'Formulaire de Commande',
        width: 'medium',
        backgroundType: 'color',
        backgroundColor: '#ffffff',
        paddingY: 'md',
        rows: [
          {
            id: createBlockId('row'),
            columnsCount: 1,
            columns: [
              {
                id: createBlockId('col'),
                width: 12,
                elements: [
                  {
                    id: createBlockId('el'),
                    type: 'form',
                    content:
                      'Formulaire de commande sécurisé Mobile Money (Wave, Orange Money) et Carte',
                    props: { align: 'center' },
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };

  const page3Content: PageContentTree = {
    version: 2,
    sections: [createThankYouSection(businessName)],
  };

  return [
    {
      name: 'Page d’Offre Principale',
      path: '/offre',
      slug: 'offre',
      order: 0,
      contentJson: page1Content,
      seoMetaJson: {
        title: `${businessName} | Offre Spéciale ${industry}`,
        description: `Découvrez la solution complète ${businessName} pour ${goal}.`,
        keywords: `${industry}, ${goal}, offre, ${businessName}`,
        author: businessName,
        socialImage: '',
        canonicalUrl: '',
        language: 'fr',
      },
    },
    {
      name: 'Commande & Réservation',
      path: '/commande',
      slug: 'commande',
      order: 1,
      contentJson: page2Content,
      seoMetaJson: {
        title: `Validation de commande | ${businessName}`,
        description: `Paiement et confirmation sécurisée de votre accès ${businessName}.`,
        keywords: 'commande, paiement, réservation',
        author: businessName,
        socialImage: '',
        canonicalUrl: '',
        language: 'fr',
      },
    },
    {
      name: 'Remerciements & Accès',
      path: '/merci',
      slug: 'merci',
      order: 2,
      contentJson: page3Content,
      seoMetaJson: {
        title: `Merci pour votre confiance | ${businessName}`,
        description: `Confirmation de votre commande ${businessName}.`,
        keywords: 'confirmation, merci',
        author: businessName,
        socialImage: '',
        canonicalUrl: '',
        language: 'fr',
      },
    },
  ];
}

/**
 * Modèles pré-construits pour la bibliothèque de templates
 */
export const SITE_PRESET_TEMPLATES = [
  {
    id: 'lead-magnet-pro',
    name: 'Tunnel Capture de Leads Pro',
    category: 'Capture',
    description:
      'Page d’optin avec promesse forte, formulaire 2 étapes et page de remerciement avec lien de téléchargement.',
    icon: 'rocket',
    pagesCount: 2,
  },
  {
    id: 'sales-checkout-master',
    name: 'Tunnel Vente & Checkout Mobile Money',
    category: 'Ventes',
    description:
      'Page de vente longue, preuve sociale, panier avec Order Bump et encaissement Wave / Orange Money.',
    icon: 'storefront',
    pagesCount: 3,
  },
  {
    id: 'mlm-duplication-system',
    name: 'Tunnel Duplication MLM & Réseau',
    category: 'Marketing Relationnel',
    description:
      'Présentation de l’opportunité d’affaires, Plan 48h, intégration WhatsApp et inscription dans l’arbre binaire.',
    icon: 'palette',
    pagesCount: 3,
  },
  {
    id: 'agency-portfolio-showcase',
    name: 'Site Web Agence & Services Digitaux',
    category: 'Sites Web',
    description:
      'Site complet 4 pages (Accueil, Services, Portfolio, Contact) avec intégration du Chat Widget direct.',
    icon: 'briefcase',
    pagesCount: 4,
  },
  {
    id: 'ecommerce-store-starter',
    name: 'Boutique E-commerce Moderne',
    category: 'Boutiques',
    description:
      'Boutique avec catalogue synchronisé, filtres de collections, fiche produit et panier d’achat rapide.',
    icon: 'storefront',
    pagesCount: 3,
  },
];

export const FUNNEL_PRESETS = [
  {
    id: 'lead_magnet',
    name: 'Capture Lead Magnet E-book',
    description: 'Page d’opt-in + Merci',
    steps: [{ name: 'Opt-in' }, { name: 'Merci' }],
  },
  {
    id: 'webinar_replay',
    name: 'Masterclass Replay & Opportunité',
    description: 'Vidéo + Offre + Commande',
    steps: [{ name: 'Masterclass' }, { name: 'Commande' }, { name: 'Merci' }],
  },
  {
    id: 'product_launch',
    name: 'Lancement Produit & Panier',
    description: 'Offre principale + Upsell',
    steps: [{ name: 'Offre' }, { name: 'Paiement' }, { name: 'Merci' }],
  },
];

export const createDefaultHeroSection = () =>
  createHeroSection(
    'Titre de votre offre irrésistible',
    'Sous-titre clair expliquant la proposition de valeur.',
  );
export const createDefaultBenefitsSection = () =>
  createFeaturesSection([
    { title: 'Bénéfice Clé 1', desc: 'Explication détaillée du premier avantage pour le client.' },
    { title: 'Bénéfice Clé 2', desc: 'Deuxième pilier indispensable à la réussite du prospect.' },
    {
      title: 'Bénéfice Clé 3',
      desc: 'Troisième force différenciante par rapport aux concurrents.',
    },
  ]);
export const createDefaultProductsSection = (title = 'Nos offres adaptées à votre activité') =>
  createProductsSection(title);
export const createDefaultThankYouSection = (business = 'Syncrolum') =>
  createThankYouSection(business);
