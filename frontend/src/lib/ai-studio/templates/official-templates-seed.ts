import type { DesignDna, PageLayoutTree, ProjectType } from '@/lib/syncrolum/ai-studio/types';

export type TemplateCategory =
  | 'BUSINESS'
  | 'MARKETING'
  | 'ECOMMERCE'
  | 'FORMATION'
  | 'MLM'
  | 'WEB_APP';

export interface OfficialTemplateDefinition {
  id: string;
  name: string;
  title?: string;
  slug: string;
  category: TemplateCategory;
  projectType: ProjectType;
  type?: string;
  description: string;
  niche: string;
  tags: string[];
  thumbnailUrl?: string;
  demoUrl?: string;
  designDna: DesignDna;
  pages: Array<{
    title: string;
    slug: string;
    isHomePage: boolean;
    seoTitle: string;
    seoDescription: string;
    layoutTree: PageLayoutTree;
  }>;
}

export const OFFICIAL_AI_STUDIO_TEMPLATES: OfficialTemplateDefinition[] = [
  // 1. SITE VITRINE AGENCE DIGITALE (4 pages)
  {
    id: 'tpl-agency-b2b',
    name: 'Site Vitrine Agence Digitale & Consulting',
    title: 'Site Vitrine Agence Digitale & Consulting',
    slug: 'agence-digitale-consulting',
    category: 'BUSINESS',
    projectType: 'WEBSITE',
    niche: 'Services Professionnels & Agences',
    description:
      'Site vitrine complet de 4 pages (Accueil, Services, Réalisations, Devis) avec proposition de valeur claire, études de cas chiffrées et formulaire de devis qualifié.',
    tags: ['Agence', 'Consulting', 'B2B', 'Devis', 'Multi-pages'],
    designDna: {
      primaryColor: '#0d9488',
      secondaryColor: '#10b981',
      backgroundColor: '#ffffff',
      surfaceColor: '#f8fafc',
      textColor: '#0f172a',
      textMuted: '#64748b',
      fontFamily: 'Inter',
      borderRadius: '0.75rem',
      style: 'modern-clean',
    },
    pages: [
      {
        title: 'Accueil',
        slug: 'accueil',
        isHomePage: true,
        seoTitle: 'Agence Digitale & Stratégie B2B | Croissance & Automatisation',
        seoDescription:
          'Nous accompagnons les entreprises ambitieuses dans leur transformation digitale, acquisition client et automatisation des processus métier.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'agency-hero',
              type: 'hero',
              title: 'Propulsez votre entreprise vers une croissance exponentielle',
              tagline: 'Agence Digitale & Conseil Stratégique B2B',
              description:
                'Nous concevons des écosystèmes digitaux sur mesure, générateurs de prospects qualifiés et automatisés de bout en bout.',
              contentJson: {
                ctaPrimaryText: 'Demander un audit gratuit',
                ctaPrimaryLink: '/devis',
                ctaSecondaryText: 'Découvrir nos réalisations',
                ctaSecondaryLink: '/realisations',
                badgeText: '✨ Partenaire certifié Syncrolum Pro',
              },
            },
            {
              id: 'agency-features',
              type: 'features',
              title: 'Nos domaines d’expertise pour votre succès',
              tagline: 'Solutions Concrètes & ROI Mesurable',
              contentJson: {
                features: [
                  {
                    title: 'Génération de Leads B2B',
                    description:
                      'Tunnels d’acquisition automatisés et qualification intelligente de prospects prêts à acheter.',
                    icon: 'target',
                  },
                  {
                    title: 'Développement Web & Applications',
                    description:
                      'Interfaces ultra-rapides, responsives et intégrées à vos outils de facturation et CRM.',
                    icon: 'code',
                  },
                  {
                    title: 'Automatisation des Ventes',
                    description:
                      'Connexion de vos flux WhatsApp, emails et pipelines pour zéro prospect perdu en route.',
                    icon: 'workflow',
                  },
                ],
              },
            },
            {
              id: 'agency-testimonials',
              type: 'testimonials',
              title: 'La confiance de nos clients en chiffres',
              tagline: 'Témoignages & Études de Cas',
              contentJson: {
                testimonials: [
                  {
                    quote:
                      'En 3 mois avec l’agence, notre pipeline commercial a triplé avec des leads beaucoup plus qualifiés.',
                    author: 'Amadou Diallo',
                    role: 'Directeur Général',
                    company: 'Sahel Logistique',
                  },
                  {
                    quote:
                      'Un travail d’une précision remarquable. Le site s’est rentabilisé dès le premier mois d’exploitation.',
                    author: 'Fatou Ndiaye',
                    role: 'Fondatrice',
                    company: 'Aura Cosmétiques',
                  },
                ],
              },
            },
            {
              id: 'agency-footer',
              type: 'footer',
              contentJson: {
                companyName: 'Syncrolum Digital Studio',
                legalNotice: 'Tous droits réservés. Propulsé par Syncrolum AI Studio.',
              },
            },
          ],
        },
      },
      {
        title: 'Services',
        slug: 'services',
        isHomePage: false,
        seoTitle: 'Nos Services & Solutions | Syncrolum Digital Studio',
        seoDescription:
          'Découvrez notre catalogue de services en stratégie digitale, design et automatisation.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'services-hero',
              type: 'hero',
              title: 'Des expertises complètes au service de votre rentabilité',
              tagline: 'Nos Offres Stratégiques',
              description:
                'Chaque service est conçu avec une exigence absolue de résultats chiffrables.',
            },
            {
              id: 'services-features',
              type: 'features',
              title: 'Packs d’accompagnement sur mesure',
              contentJson: {
                features: [
                  {
                    title: 'Audit Stratégique & Diagnostic',
                    description: 'Analyse complète de vos goulots d’étranglement commerciaux.',
                    icon: 'search',
                  },
                  {
                    title: 'Refonte d’Écosystème Web',
                    description: 'Architecture moderne, responsive et optimisée pour le SEO.',
                    icon: 'layout',
                  },
                  {
                    title: 'Intégration CRM & Paiements',
                    description:
                      'Connexion aux passerelles de paiement locales et internationales.',
                    icon: 'credit-card',
                  },
                ],
              },
            },
            {
              id: 'services-cta',
              type: 'cta',
              title: 'Vous avez un projet spécifique en tête ?',
              contentJson: {
                ctaPrimaryText: 'Discuter avec un consultant',
                ctaPrimaryLink: '/devis',
              },
            },
          ],
        },
      },
      {
        title: 'Réalisations',
        slug: 'realisations',
        isHomePage: false,
        seoTitle: 'Études de Cas & Réalisations | Syncrolum Digital Studio',
        seoDescription:
          'Consultez les résultats mesurables obtenus pour nos partenaires et clients B2B.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'cases-hero',
              type: 'hero',
              title: 'Nos résultats parlent pour nous',
              tagline: 'Études de Cas Concrètes',
              description:
                'Découvrez comment nous avons transformé des défis commerciaux en victoires pérennes.',
            },
            {
              id: 'cases-testimonials',
              type: 'testimonials',
              title: 'Témoignages de dirigeants',
              contentJson: {
                testimonials: [
                  {
                    author: 'Ibrahim Koné',
                    company: 'TechIvoire',
                    quote: '+240% de chiffre d’affaires en ligne en 6 mois.',
                    role: 'CEO',
                  },
                  {
                    author: 'Mariam Cissé',
                    company: 'Global Agri',
                    quote: 'Nos rendez-vous commerciaux sont désormais 100% automatisés.',
                    role: 'COO',
                  },
                ],
              },
            },
          ],
        },
      },
      {
        title: 'Devis & Contact',
        slug: 'devis',
        isHomePage: false,
        seoTitle: 'Demande de Devis Gratuit | Syncrolum Digital Studio',
        seoDescription: 'Obtenez une estimation personnalisée sous 24h pour votre projet digital.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'contact-form',
              type: 'form',
              title: 'Parlons de votre projet',
              tagline: 'Devis personnalisé gratuit sous 24h ouvrées',
              contentJson: {
                fields: [
                  { name: 'name', label: 'Nom complet', type: 'text', required: true },
                  {
                    name: 'company',
                    label: 'Nom de votre entreprise',
                    type: 'text',
                    required: true,
                  },
                  {
                    name: 'email',
                    label: 'Adresse email professionnelle',
                    type: 'email',
                    required: true,
                  },
                  {
                    name: 'phone',
                    label: 'Numéro de téléphone / WhatsApp',
                    type: 'tel',
                    required: true,
                  },
                  { name: 'budget', label: 'Budget estimé', type: 'text', required: false },
                  {
                    name: 'message',
                    label: 'Description de vos besoins',
                    type: 'textarea',
                    required: true,
                  },
                ],
                submitText: 'Envoyer ma demande de devis',
                successMessage:
                  'Votre demande a été reçue ! Un consultant vous contactera sous 24 heures.',
              },
            },
          ],
        },
      },
    ],
  },

  // 2. SITE CONSULTANT / CABINET B2B (3 pages)
  {
    id: 'tpl-consultant-b2b',
    name: 'Cabinet de Conseil & Stratégie B2B',
    title: 'Cabinet de Conseil & Stratégie B2B',
    slug: 'cabinet-conseil-strategie-b2b',
    category: 'BUSINESS',
    projectType: 'WEBSITE',
    niche: 'Conseil en Direction & Finance',
    description:
      'Site élégant pour consultants indépendants et cabinets d’expertise. 3 pages : Positionnement & Vision, Méthodologie propriétaire, et Prise de rendez-vous d’audit.',
    tags: ['Consultant', 'Finance', 'Stratégie', 'Audit', 'B2B'],
    designDna: {
      primaryColor: '#0f766e',
      secondaryColor: '#059669',
      backgroundColor: '#ffffff',
      surfaceColor: '#f8fafc',
      textColor: '#0f172a',
      textMuted: '#475569',
      fontFamily: 'Inter',
      borderRadius: '0.5rem',
      style: 'modern-clean',
    },
    pages: [
      {
        title: 'Accueil',
        slug: 'accueil',
        isHomePage: true,
        seoTitle: 'Cabinet Conseil en Performance & Stratégie d’Entreprise',
        seoDescription:
          'Clarifiez votre vision stratégique, optimisez votre rentabilité et accélérez votre expansion.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'consultant-hero',
              type: 'hero',
              title: 'Décisions stratégiques éclairées pour dirigeants exigeants',
              tagline: 'Conseil de Haut Niveau & Gouvernance',
              description:
                'Nous apportons la rigueur analytique et la vision opérationnelle pour sécuriser vos investissements majeurs.',
              contentJson: {
                ctaPrimaryText: 'Réserver un entretien d’audit',
                ctaPrimaryLink: '/audit',
                ctaSecondaryText: 'Notre méthodologie',
                ctaSecondaryLink: '/methodologie',
              },
            },
            {
              id: 'consultant-features',
              type: 'features',
              title: 'Piliers d’intervention du cabinet',
              contentJson: {
                features: [
                  {
                    title: 'Diagnostic Financier & Restructuration',
                    description: 'Optimisation de la trésorerie et levée de fonds institutionnels.',
                    icon: 'trending-up',
                  },
                  {
                    title: 'Gouvernance & Alignement Exécutif',
                    description: 'Structuration des comités de direction et plans de relève.',
                    icon: 'shield',
                  },
                  {
                    title: 'Expansion Régionale & Internationale',
                    description: 'Études de marché et partenariats stratégiques ciblés.',
                    icon: 'globe',
                  },
                ],
              },
            },
          ],
        },
      },
      {
        title: 'Méthodologie',
        slug: 'methodologie',
        isHomePage: false,
        seoTitle: 'Notre Méthode d’Intervention | Cabinet Conseil',
        seoDescription:
          'Un processus éprouvé en 4 étapes pour garantir l’atteinte de vos objectifs stratégiques.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'method-hero',
              type: 'hero',
              title: 'Une démarche rigoureuse sans compromis',
              tagline: 'Le Cadre Opérationnel',
              description: 'De l’immersion terrain jusqu’au déploiement des recommandations.',
            },
            {
              id: 'method-features',
              type: 'features',
              title: 'Les 4 étapes de notre accompagnement',
              contentJson: {
                features: [
                  {
                    title: '1. Immersion & Données',
                    description: 'Cartographie complète de votre écosystème financier et humain.',
                    icon: 'file-text',
                  },
                  {
                    title: '2. Recommandations Clés',
                    description: 'Rapport d’arbitrage décisionnel avec scénarios chiffrés.',
                    icon: 'check-square',
                  },
                  {
                    title: '3. Pilotage de Transition',
                    description: 'Accompagnement hebdomadaire des équipes clés.',
                    icon: 'compass',
                  },
                  {
                    title: '4. Mesure d’Impact',
                    description: 'Revue des indicateurs clés et pérennisation des acquis.',
                    icon: 'bar-chart-2',
                  },
                ],
              },
            },
          ],
        },
      },
      {
        title: 'Audit Stratégique',
        slug: 'audit',
        isHomePage: false,
        seoTitle: 'Réserver un Audit Stratégique | Cabinet Conseil',
        seoDescription:
          'Sollicitez un premier échange confidentiel de 45 minutes avec un associé du cabinet.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'audit-form',
              type: 'form',
              title: 'Demande d’entretien confidentiel',
              tagline: 'Échange préliminaire de 45 minutes sans engagement',
              contentJson: {
                fields: [
                  { name: 'name', label: 'Nom & Prénom', type: 'text', required: true },
                  {
                    name: 'position',
                    label: 'Fonction (DG, DAF, Administrateur)',
                    type: 'text',
                    required: true,
                  },
                  {
                    name: 'company',
                    label: 'Entreprise & Secteur d’activité',
                    type: 'text',
                    required: true,
                  },
                  { name: 'email', label: 'Email professionnel', type: 'email', required: true },
                  { name: 'phone', label: 'Téléphone direct', type: 'tel', required: true },
                  {
                    name: 'subject',
                    label: 'Enjeu prioritaire abordé',
                    type: 'textarea',
                    required: true,
                  },
                ],
                submitText: 'Confirmer ma demande d’entretien',
                successMessage:
                  'Votre demande a été transmise au secrétariat des associés. Un créneau vous sera proposé sous 12h.',
              },
            },
          ],
        },
      },
    ],
  },

  // 3. LANDING PAGE VENTE FORMATION + VSL (1 page haute conversion)
  {
    id: 'tpl-formation-vsl',
    name: 'Landing Page Vente Formation & Masterclass (VSL)',
    title: 'Landing Page Vente Formation & Masterclass (VSL)',
    slug: 'formation-masterclass-vsl',
    category: 'FORMATION',
    projectType: 'LANDING_PAGE',
    niche: 'Infopreneuriat, Coaching & Formations en Ligne',
    description:
      'Page de vente optimisée pour la conversion avec lecteur vidéo VSL, bénéfices clés, programme détaillé, avis d’élèves certifiés, compte à rebours d’urgence et bon de commande direct.',
    tags: ['Formation', 'VSL', 'Coaching', 'Haute Conversion', 'Paiement'],
    designDna: {
      primaryColor: '#0d9488',
      secondaryColor: '#10b981',
      backgroundColor: '#ffffff',
      surfaceColor: '#f8fafc',
      textColor: '#0f172a',
      textMuted: '#64748b',
      fontFamily: 'Plus Jakarta Sans',
      borderRadius: '1rem',
      style: 'modern-clean',
    },
    pages: [
      {
        title: 'Masterclass Complète',
        slug: 'accueil',
        isHomePage: true,
        seoTitle: 'Formation Complète : Devenez un Expert Reconnu en 6 Semaines',
        seoDescription:
          'Découvrez la méthode étape par étape pour maîtriser les compétences les plus demandées sur le marché.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'vsl-hero',
              type: 'hero',
              title: 'La méthode pas-à-pas pour générer vos premiers 5 000 € / mois',
              tagline: 'Formation Certifiante 100% Pratique',
              description:
                'Regardez la vidéo ci-dessous avant que l’offre spéciale de lancement ne se termine.',
              contentJson: {
                badgeText: '🔥 Session limitée à 50 participants',
                ctaPrimaryText: 'Rejoindre la formation maintenant',
                ctaPrimaryLink: '#commander',
              },
            },
            {
              id: 'vsl-features',
              type: 'features',
              title: 'Ce que vous allez apprendre module par module',
              tagline: 'Le Programme Structuré',
              contentJson: {
                features: [
                  {
                    title: 'Module 1 : Les Fondations & Mindset',
                    description:
                      'Définissez votre offre irrésistible et votre positionnement premium.',
                    icon: 'award',
                  },
                  {
                    title: 'Module 2 : Acquisition & Visibilité',
                    description:
                      'Générez un flux continu de prospects qualifiés sans publicité payante.',
                    icon: 'zap',
                  },
                  {
                    title: 'Module 3 : Clôture de Ventes',
                    description:
                      'Les scripts exacts pour transformer 1 prospect sur 3 en client fidèle.',
                    icon: 'check-circle',
                  },
                  {
                    title: 'Module 4 : Automatisation & Délégation',
                    description: 'Mettez votre activité sur pilote automatique avec Syncrolum.',
                    icon: 'cpu',
                  },
                ],
              },
            },
            {
              id: 'vsl-pricing',
              type: 'pricing',
              title: 'Investissez dans vos compétences aujourd’hui',
              tagline: 'Garantie Satisfait ou Remboursé 30 Jours',
              contentJson: {
                price: '197 €',
                originalPrice: '497 €',
                features: [
                  'Accès à vie aux 24 leçons vidéo HD',
                  'Fichiers sources, templates et scripts téléchargeables',
                  'Accès au groupe privé des diplômés Syncrolum',
                  'Session live mensuelle de questions/réponses',
                  'Certificat officiel de fin de formation',
                ],
                ctaText: 'Valider mon inscription immédiate',
                ctaLink: '#commander',
              },
            },
            {
              id: 'vsl-faq',
              type: 'faq',
              title: 'Questions fréquentes avant de rejoindre',
              contentJson: {
                items: [
                  {
                    question: 'À qui s’adresse cette formation ?',
                    answer:
                      'Aux entrepreneurs, freelances et professionnels souhaitant acquérir des compétences concrètes et immédiatement monétisables.',
                  },
                  {
                    question: 'Combien de temps faut-il consacrer par semaine ?',
                    answer:
                      'Comptez environ 3 à 5 heures par semaine pour suivre les cours et mettre en pratique les exercices.',
                  },
                  {
                    question: 'Quels sont les moyens de paiement acceptés ?',
                    answer:
                      'Cartes bancaires Visa/Mastercard ainsi que Mobile Money (Wave, Orange Money, MTN MoMo).',
                  },
                ],
              },
            },
            {
              id: 'vsl-footer',
              type: 'footer',
              contentJson: {
                companyName: 'Syncrolum Learning Academy',
                legalNotice: 'Conditions Générales de Vente • Politique de Confidentialité',
              },
            },
          ],
        },
      },
    ],
  },

  // 4. TUNNEL WEBINAIRE 2 ÉTAPES (Page d'inscription + Confirmation)
  {
    id: 'tpl-webinar-calendar',
    name: 'Tunnel Webinaire & Masterclass Live (2 étapes)',
    title: 'Tunnel Webinaire & Masterclass Live (2 étapes)',
    slug: 'tunnel-webinaire-masterclass-live',
    category: 'MARKETING',
    projectType: 'FUNNEL',
    niche: 'Webinaires & Événements en Ligne',
    description:
      'Tunnel d’inscription haute conversion en 2 étapes : Page de capture avec compte à rebours et rappel SMS/WhatsApp, et Page de confirmation avec ajout au calendrier et salle d’attente.',
    tags: ['Webinaire', 'Tunnel', 'Lead Gen', 'Calendrier', 'WhatsApp'],
    designDna: {
      primaryColor: '#0d9488',
      secondaryColor: '#10b981',
      backgroundColor: '#ffffff',
      surfaceColor: '#f8fafc',
      textColor: '#0f172a',
      textMuted: '#64748b',
      fontFamily: 'Inter',
      borderRadius: '0.75rem',
      style: 'modern-clean',
    },
    pages: [
      {
        title: 'Inscription Webinaire',
        slug: 'accueil',
        isHomePage: true,
        seoTitle: 'Masterclass Gratuite en Direct | Réservez Votre Place',
        seoDescription:
          'Inscrivez-vous à notre conférence interactive pour découvrir les meilleures pratiques de croissance.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'webinar-hero',
              type: 'hero',
              title: 'Masterclass en Direct : Maîtriser les Clés du Succès Digital',
              tagline: 'Conférence Exclusive — Nombre de Connexions Restreint',
              description:
                'Rejoignez-nous en direct pour découvrir les stratégies concrètes applicables dès ce soir à votre activité.',
              contentJson: {
                ctaPrimaryText: 'Réserver ma place gratuite',
                ctaPrimaryLink: '#formulaire',
                badgeText: '🔴 Diffusion en direct haute définition',
              },
            },
            {
              id: 'webinar-form',
              type: 'form',
              title: 'Validez votre inscription pour recevoir le lien de connexion',
              tagline: 'Rappel automatique envoyé par SMS 15 min avant le début',
              contentJson: {
                fields: [
                  { name: 'name', label: 'Votre nom complet', type: 'text', required: true },
                  { name: 'email', label: 'Votre adresse email', type: 'email', required: true },
                  {
                    name: 'phone',
                    label: 'Votre numéro pour le rappel WhatsApp/SMS',
                    type: 'tel',
                    required: true,
                  },
                ],
                submitText: 'Bloquer mon accès à la conférence',
                successMessage:
                  'Votre accès est confirmé ! Redirection vers la page de confirmation...',
              },
            },
          ],
        },
      },
      {
        title: 'Confirmation & Salle d’attente',
        slug: 'confirmation',
        isHomePage: false,
        seoTitle: 'Inscription Validée ! | Votre Lien d’Accès',
        seoDescription:
          'Ajoutez l’événement à votre agenda et rejoignez le canal WhatsApp des participants.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'confirm-hero',
              type: 'hero',
              title: 'Félicitations, votre place est officiellement réservée !',
              tagline: 'Dernière étape importante',
              description:
                'Un email contenant votre lien de connexion unique vient de vous être envoyé.',
              contentJson: {
                ctaPrimaryText: 'Ajouter à Google Calendar',
                ctaPrimaryLink: '#calendar',
                ctaSecondaryText: 'Rejoindre le canal WhatsApp VIP',
                ctaSecondaryLink: '#whatsapp',
              },
            },
          ],
        },
      },
    ],
  },

  // 5. BOUTIQUE PRODUITS & MOBILE MONEY (connectée à SYNCROLUM_PAYMENTS)
  {
    id: 'tpl-mobile-money-store',
    name: 'Boutique Produits & Paiements Mobile Money',
    title: 'Boutique Produits & Paiements Mobile Money',
    slug: 'boutique-produits-mobile-money',
    category: 'ECOMMERCE',
    projectType: 'WEBSITE',
    niche: 'Commerce en Ligne & Produits Physiques',
    description:
      'Boutique e-commerce fluide avec grille de produits, fiches descriptives, panier dynamique et paiement express connecté à Wave, Orange Money, MTN MoMo et Carte Bancaire.',
    tags: ['E-Commerce', 'Boutique', 'Mobile Money', 'Wave', 'Orange Money'],
    designDna: {
      primaryColor: '#0d9488',
      secondaryColor: '#10b981',
      backgroundColor: '#ffffff',
      surfaceColor: '#f8fafc',
      textColor: '#0f172a',
      textMuted: '#64748b',
      fontFamily: 'Inter',
      borderRadius: '0.75rem',
      style: 'modern-clean',
    },
    pages: [
      {
        title: 'Boutique',
        slug: 'accueil',
        isHomePage: true,
        seoTitle: 'Boutique Officielle | Produits Exclusifs & Livraison Rapide',
        seoDescription:
          'Commandez en quelques clics avec règlement sécurisé par Mobile Money et carte bancaire.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'store-hero',
              type: 'hero',
              title: 'L’excellence des produits livrée directement chez vous',
              tagline: 'Boutique Officielle & Produits Certifiés',
              description:
                'Paiement ultra-sécurisé par Wave, Orange Money, MTN MoMo et livraison suivie en 24-48h.',
              contentJson: {
                ctaPrimaryText: 'Voir la collection',
                ctaPrimaryLink: '#produits',
                badgeText: '🚀 Livraison express disponible',
              },
            },
            {
              id: 'store-pricing',
              type: 'pricing',
              title: 'Nos meilleures ventes de la semaine',
              tagline: 'Produits Phares',
              contentJson: {
                products: [
                  { title: 'Pack Découverte Essentiel', price: '15 000 FCFA', badge: 'Populaire' },
                  { title: 'Coffret Premium Intégral', price: '35 000 FCFA', badge: 'Recommandé' },
                  { title: 'Édition Prestige Collector', price: '65 000 FCFA', badge: 'Exclusif' },
                ],
              },
            },
            {
              id: 'store-form',
              type: 'form',
              title: 'Commande express avec livraison à domicile',
              tagline: 'Paiement à la livraison ou via Mobile Money sécurisé',
              contentJson: {
                fields: [
                  { name: 'name', label: 'Nom complet', type: 'text', required: true },
                  {
                    name: 'phone',
                    label: 'Numéro WhatsApp de livraison',
                    type: 'tel',
                    required: true,
                  },
                  { name: 'city', label: 'Ville et quartier', type: 'text', required: true },
                  { name: 'product', label: 'Produit choisi', type: 'select', required: true },
                ],
                submitText: 'Valider ma commande en 1 clic',
                successMessage:
                  'Votre commande a été transmise ! Notre équipe logistique vous contactera par WhatsApp pour convenir de l’heure de livraison.',
              },
            },
            {
              id: 'store-footer',
              type: 'footer',
              contentJson: {
                companyName: 'Syncrolum Store',
                legalNotice: 'Paiements sécurisés via Syncrolum Payments Gateway.',
              },
            },
          ],
        },
      },
    ],
  },

  // 6. PORTAIL ACADÉMIE & ESPACE MEMBRE
  {
    id: 'tpl-academy-portal',
    name: 'Portail Académie & Espace Membre Privé',
    title: 'Portail Académie & Espace Membre Privé',
    slug: 'portail-academie-espace-membre',
    category: 'FORMATION',
    projectType: 'MEMBERSHIP_PORTAL',
    niche: 'Éducation, Formations & Écoles Virtuelles',
    description:
      'Portail sécurisé pour étudiants et membres abonnés : catalogue de cours, leçons vidéo, suivi de progression pas-à-pas et espace de téléchargement de ressources.',
    tags: ['Académie', 'Espace Membre', 'Cours', 'LMS', 'Vidéos'],
    designDna: {
      primaryColor: '#0d9488',
      secondaryColor: '#10b981',
      backgroundColor: '#ffffff',
      surfaceColor: '#f8fafc',
      textColor: '#0f172a',
      textMuted: '#64748b',
      fontFamily: 'Inter',
      borderRadius: '0.75rem',
      style: 'modern-clean',
    },
    pages: [
      {
        title: 'Tableau de Bord Membre',
        slug: 'accueil',
        isHomePage: true,
        seoTitle: 'Mon Espace Membre | Syncrolum Academy',
        seoDescription:
          'Accédez à l’intégralité de vos programmes de formation et suivez votre avancement.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'academy-hero',
              type: 'hero',
              title: 'Bienvenue dans votre académie d’apprentissage',
              tagline: 'Espace Membre & Parcours de Formation',
              description:
                'Reprenez vos leçons là où vous vous êtes arrêté et accédez aux ressources exclusives réservées aux membres.',
              contentJson: {
                ctaPrimaryText: 'Continuer ma dernière leçon',
                ctaPrimaryLink: '#cours',
                badgeText: '🎓 Progression globale : 45%',
              },
            },
            {
              id: 'academy-features',
              type: 'features',
              title: 'Vos cours et modules débloqués',
              tagline: 'Parcours Actifs',
              contentJson: {
                features: [
                  {
                    title: 'Architecture & Systèmes Cloud',
                    description: '12 leçons vidéo • 4 quiz de validation',
                    icon: 'server',
                  },
                  {
                    title: 'Automatisation & IA Générative',
                    description: '8 leçons vidéo • 2 ateliers pratiques',
                    icon: 'zap',
                  },
                  {
                    title: 'Croissance & Ventes B2B',
                    description: '15 leçons vidéo • Templates fournis',
                    icon: 'trending-up',
                  },
                ],
              },
            },
            {
              id: 'academy-footer',
              type: 'footer',
              contentJson: {
                companyName: 'Syncrolum Academy',
                legalNotice: 'Espace réservé aux étudiants et membres certifiés.',
              },
            },
          ],
        },
      },
    ],
  },

  // 7. TUNNEL RECRUTEMENT & DUPLICATION ÉQUIPE MLM
  {
    id: 'tpl-mlm-duplication',
    name: 'Tunnel Recrutement & Duplication MLM',
    title: 'Tunnel Recrutement & Duplication MLM',
    slug: 'tunnel-recrutement-duplication-mlm',
    category: 'MLM',
    projectType: 'FUNNEL',
    niche: 'Marketing de Réseau & Vente Directe',
    description:
      'Tunnel d’acquisition et de recrutement conçu pour les leaders MLM et réseaux de distribution : présentation de l’opportunité, témoignages de leaders et formulaire de qualification automatique.',
    tags: ['MLM', 'Recrutement', 'Réseau', 'Duplication', 'Qualification'],
    designDna: {
      primaryColor: '#0d9488',
      secondaryColor: '#10b981',
      backgroundColor: '#ffffff',
      surfaceColor: '#f8fafc',
      textColor: '#0f172a',
      textMuted: '#64748b',
      fontFamily: 'Inter',
      borderRadius: '0.75rem',
      style: 'modern-clean',
    },
    pages: [
      {
        title: 'Présentation Opportunité',
        slug: 'accueil',
        isHomePage: true,
        seoTitle: 'Découvrez une Opportunité d’Affaires Exceptionnelle',
        seoDescription:
          'Construisez une liberté financière durable avec notre équipe et notre système de formation clé en main.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'mlm-hero',
              type: 'hero',
              title: 'Bâtissez votre indépendance financière avec une équipe de leaders',
              tagline: 'Système Clé en Main & Duplication Garantie',
              description:
                'Rejoignez un réseau dynamique qui vous fournit tous les outils, formations et accompagnement pour réussir.',
              contentJson: {
                ctaPrimaryText: 'Postuler pour intégrer l’équipe',
                ctaPrimaryLink: '#candidature',
                badgeText: '🤝 Plus de 1 200 partenaires actifs',
              },
            },
            {
              id: 'mlm-features',
              type: 'features',
              title: 'Pourquoi notre équipe fait la différence',
              tagline: 'Les Avantages du Réseau',
              contentJson: {
                features: [
                  {
                    title: 'Formation continue offerte',
                    description:
                      'Coaching hebdomadaire en direct et accès à notre académie privée.',
                    icon: 'graduation-cap',
                  },
                  {
                    title: 'Outils de prospection automatisés',
                    description:
                      'Des tunnels et pages personnalisées prêtes à l’emploi pour vous dupliquer.',
                    icon: 'copy',
                  },
                  {
                    title: 'Plan de rémunération généreux',
                    description: 'Commissions directes, bonus d’équipe et récompenses régulières.',
                    icon: 'dollar-sign',
                  },
                ],
              },
            },
            {
              id: 'mlm-form',
              type: 'form',
              title: 'Formulaire de candidature & qualification',
              tagline: 'Nous sélectionnons 5 nouveaux partenaires motivés ce mois-ci',
              contentJson: {
                fields: [
                  { name: 'name', label: 'Votre nom complet', type: 'text', required: true },
                  { name: 'email', label: 'Votre adresse email', type: 'email', required: true },
                  { name: 'phone', label: 'Votre numéro WhatsApp', type: 'tel', required: true },
                  {
                    name: 'experience',
                    label: 'Avez-vous déjà fait de la vente ou du MLM ?',
                    type: 'select',
                    required: true,
                  },
                  {
                    name: 'motivation',
                    label: 'Quel est votre objectif de revenus mensuels ?',
                    type: 'text',
                    required: true,
                  },
                ],
                submitText: 'Soumettre ma candidature pour l’équipe',
                successMessage:
                  'Candidature reçue ! Un leader de notre équipe vous contactera sous 24h pour un entretien d’évaluation.',
              },
            },
            {
              id: 'mlm-footer',
              type: 'footer',
              contentJson: {
                companyName: 'Équipe Expansion Syncrolum',
                legalNotice: 'Opportunité d’affaires indépendante.',
              },
            },
          ],
        },
      },
    ],
  },

  // 8. TABLEAU DE BORD COMMERCIAL & SUIVI DE PROSPECTS (Mini Web App)
  {
    id: 'tpl-saas-estimate-app',
    name: 'Tableau de Bord Commercial & Suivi de Prospects',
    title: 'Tableau de Bord Commercial & Suivi de Prospects',
    slug: 'tableau-bord-commercial-prospects',
    category: 'WEB_APP',
    projectType: 'WEB_APP',
    niche: 'Productivité Commerciale & SaaS B2B',
    description:
      'Application interactive légère pour commerciaux et consultants : calcul d’estimation financière, suivi des étapes du pipeline et tableau de bord récapitulatif des opportunités.',
    tags: ['Web App', 'CRM', 'Pipeline', 'Simulateur', 'Tableau de Bord'],
    designDna: {
      primaryColor: '#0d9488',
      secondaryColor: '#10b981',
      backgroundColor: '#ffffff',
      surfaceColor: '#f8fafc',
      textColor: '#0f172a',
      textMuted: '#64748b',
      fontFamily: 'Inter',
      borderRadius: '0.75rem',
      style: 'tech-saas',
    },
    pages: [
      {
        title: 'Estimateur & Dashboard',
        slug: 'accueil',
        isHomePage: true,
        seoTitle: 'Simulateur d’Opportunités Commerciales & ROI',
        seoDescription:
          'Estimez en temps réel le potentiel financier de vos contrats et suivez vos indicateurs de conversion.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'saas-hero',
              type: 'hero',
              title: 'Calculez la rentabilité de vos projets commerciaux en direct',
              tagline: 'Outil d’Estimation Interactif',
              description:
                'Ajustez le volume de transactions et le panier moyen pour visualiser instantanément vos gains projetés.',
              contentJson: {
                ctaPrimaryText: 'Lancer une simulation',
                ctaPrimaryLink: '#simulateur',
                badgeText: '⚡ Calculateur dynamique temps réel',
              },
            },
            {
              id: 'saas-features',
              type: 'features',
              title: 'Indicateurs clés du simulateur',
              contentJson: {
                features: [
                  {
                    title: 'Taux de Conversion Projeté',
                    description:
                      'Estimation basée sur les données moyennes de votre secteur d’activité.',
                    icon: 'activity',
                  },
                  {
                    title: 'Valeur Vie Client (LTV)',
                    description:
                      'Projection de la récurrence des paiements sur 12 mois consécutifs.',
                    icon: 'repeat',
                  },
                  {
                    title: 'Retour sur Investissement (ROI)',
                    description: 'Calcul automatique du seuil de rentabilité après amortissement.',
                    icon: 'percent',
                  },
                ],
              },
            },
            {
              id: 'saas-footer',
              type: 'footer',
              contentJson: {
                companyName: 'Syncrolum SaaS Tools',
                legalNotice: 'Simulateur interactif propulsé par Syncrolum Web Apps.',
              },
            },
          ],
        },
      },
    ],
  },
];
