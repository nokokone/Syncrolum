import type { DesignDna, PageLayoutTree, ProjectType } from '../types';

export interface StudioTemplateItem {
  id: string;
  name: string;
  slug: string;
  niche: string;
  category: 'AGENCY' | 'MLM' | 'ECOMMERCE' | 'EDUCATION' | 'SAAS' | 'EVENTS';
  projectType: ProjectType;
  description: string;
  previewUrl?: string;
  tags: string[];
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

export const AI_STUDIO_TEMPLATES_CATALOG: StudioTemplateItem[] = [
  {
    id: 'tpl-agency-b2b',
    name: 'Agence Digitale & Consulting B2B',
    slug: 'agence-digitale-consulting',
    niche: 'Services Professionnels & Agences',
    category: 'AGENCY',
    projectType: 'WEBSITE',
    description:
      'Site vitrine institutionnel ultra-moderne avec proposition de valeur claire, grille d’expertises, études de cas chiffrées et formulaire de devis connecté au CRM Syncrolum.',
    tags: ['Agence', 'Consulting', 'B2B', 'Devis', 'CRM'],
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
              tagline: 'Expertise Digitale & Automatisation Métier',
              description:
                'Nous concevons des stratégies d’acquisition sur mesure et automatisons vos processus commerciaux pour doubler votre chiffre d’affaires.',
              contentJson: {
                ctaPrimaryText: 'Demander un audit gratuit',
                ctaPrimaryLink: '#devis',
                ctaSecondaryText: 'Découvrir nos résultats',
                ctaSecondaryLink: '#etudes-de-cas',
                badgeText: '⭐ Partenaire de confiance de 150+ entreprises',
              },
            },
            {
              id: 'agency-features',
              type: 'features',
              title: 'Nos 3 piliers d’excellence',
              tagline: 'Ce que nous apportons à votre écosystème',
              contentJson: {
                features: [
                  {
                    icon: 'TrendingUp',
                    title: 'Acquisition Client Haute Conversion',
                    desc: 'Tunnels de vente personnalisés, campagnes ciblées et tracking ROI précis pour générer un flux continu de prospects qualifiés.',
                  },
                  {
                    icon: 'Cpu',
                    title: 'Automatisation CRM & Processus',
                    desc: 'Connexion de vos formulaires, relances WhatsApp/SMS automatiques et synchronisation fluide avec votre base CRM.',
                  },
                  {
                    icon: 'ShieldCheck',
                    title: 'Paiements & Encaissement Sécurisé',
                    desc: 'Intégration native des passerelles Mobile Money (Wave, Orange Money, MTN MoMo) et Stripe pour sécuriser chaque transaction.',
                  },
                ],
              },
            },
            {
              id: 'agency-testimonials',
              type: 'testimonials',
              title: 'Ils ont transformé leur activité avec nous',
              contentJson: {
                testimonials: [
                  {
                    author: 'Amadou Diallo',
                    role: 'Directeur Général, Afrique Logistique',
                    content:
                      'Grâce aux automatisations et à notre nouveau tunnel, nous avons augmenté nos signatures de devis de 65 % en 90 jours.',
                  },
                  {
                    author: 'Marie-Claire Konan',
                    role: 'Fondatrice, Cabinet MCK',
                    content:
                      'Une équipe réactive et une interface client d’une clarté remarquable. Nos prospects réservent directement dans notre calendrier.',
                  },
                ],
              },
            },
            {
              id: 'agency-form',
              type: 'form',
              title: 'Sollicitez votre audit stratégique offert',
              tagline: 'Réponse sous 24h ouvrées par un consultant senior',
              contentJson: {
                fields: [
                  { name: 'name', label: 'Nom complet', type: 'text', required: true },
                  { name: 'email', label: 'Adresse email professionnelle', type: 'email', required: true },
                  { name: 'phone', label: 'Téléphone / WhatsApp', type: 'tel', required: true },
                  { name: 'company', label: 'Entreprise & Secteur', type: 'text', required: true },
                  { name: 'budget', label: 'Budget mensuel estimé', type: 'text', required: false },
                ],
                submitText: 'Envoyer ma demande d’audit',
                successMessage: 'Votre demande a bien été transmise. Un consultant vous contactera rapidement.',
              },
            },
            {
              id: 'agency-footer',
              type: 'footer',
              contentJson: {
                companyName: 'Syncrolum Consulting Group',
                legalNotice: 'Tous droits réservés © 2026. Conforme aux standards RGPD et sécurité SaaS.',
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: 'tpl-mlm-duplication',
    name: 'Tunnel de Capture & Duplication MLM 48h',
    slug: 'tunnel-duplication-mlm',
    niche: 'Marketing de Réseau & Vente Directe',
    category: 'MLM',
    projectType: 'FUNNEL',
    description:
      'Parcours de conversion clé en main pour leaders MLM : vidéo d’opportunité, formulaire de qualification 3 étapes et page d’intégration distributeur avec parrainage répliqué.',
    tags: ['MLM', 'Marketing de Réseau', 'Duplication', 'Capture', 'WhatsApp'],
    designDna: {
      primaryColor: '#0d9488',
      secondaryColor: '#10b981',
      backgroundColor: '#ffffff',
      surfaceColor: '#f0fdf4',
      textColor: '#0f172a',
      textMuted: '#64748b',
      fontFamily: 'Plus Jakarta Sans',
      borderRadius: '1rem',
      style: 'modern-clean',
    },
    pages: [
      {
        title: 'Capture',
        slug: 'capture',
        isHomePage: true,
        seoTitle: 'Découvrez le Système Clé en Main de Duplication en 48h',
        seoDescription:
          'Accédez à la présentation vidéo exclusive et rejoignez une équipe leader dotée d’outils digitaux automatisés.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'mlm-hero',
              type: 'hero',
              title: 'Le système digital qui duplique votre réseau sans prospection à froid',
              tagline: 'Système Exclusif Réservé aux Membres de l’Équipe',
              description:
                'Découvrez la méthode exacte utilisée par plus de 450 partenaires pour générer des prospects qualifiés et bâtir un revenu résiduel durable.',
              contentJson: {
                ctaPrimaryText: 'Voir la vidéo explicative (15 min)',
                ctaPrimaryLink: '#video-presentation',
                badgeText: '⚡ Duplication garantie en moins de 48 heures',
              },
            },
            {
              id: 'mlm-features',
              type: 'features',
              title: 'Pourquoi ce système transforme vos résultats',
              contentJson: {
                features: [
                  {
                    icon: 'Repeat',
                    title: 'Duplication 100 % Automatisée',
                    desc: 'Chaque nouveau filleul reçoit immédiatement son tunnel répliqué avec ses propres coordonnées et lien de parrainage.',
                  },
                  {
                    icon: 'MessageCircle',
                    title: 'Intégration Directe WhatsApp',
                    desc: 'Les prospects qualifiés atterrissent instantanément dans votre messagerie WhatsApp pour une clôture humaine rapide.',
                  },
                  {
                    icon: 'Award',
                    title: 'Académie de Formation Intégrée',
                    desc: 'Accès 24/7 aux modules de formation, scripts de communication et plans de rémunération décryptés.',
                  },
                ],
              },
            },
            {
              id: 'mlm-form',
              type: 'form',
              title: 'Rejoignez l’équipe et recevez votre tunnel personnalisé',
              tagline: 'Places limitées par promotion de mentorat',
              contentJson: {
                fields: [
                  { name: 'firstName', label: 'Prénom', type: 'text', required: true },
                  { name: 'whatsapp', label: 'Numéro WhatsApp (avec indicatif)', type: 'tel', required: true },
                  { name: 'city', label: 'Ville & Pays de résidence', type: 'text', required: true },
                ],
                submitText: 'Postuler pour intégrer l’équipe',
                successMessage: 'Félicitations ! Votre profil est en cours de validation. Vous allez être redirigé vers WhatsApp.',
              },
            },
            {
              id: 'mlm-footer',
              type: 'footer',
              contentJson: {
                companyName: 'Équipe Leader Momentum — Syncrolum Network',
                legalNotice: 'Ce site est édité par des distributeurs indépendants.',
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: 'tpl-mobile-money-store',
    name: 'Landing Page E-Commerce avec Mobile Money',
    slug: 'ecommerce-mobile-money',
    niche: 'Commerce & Vente de Produits',
    category: 'ECOMMERCE',
    projectType: 'LANDING_PAGE',
    description:
      'Page de vente optimisée pour l’Afrique et l’international avec encaissement instantané Wave, Orange Money, MTN MoMo, Free Money et Cartes Bancaires (Bictorys & Stripe).',
    tags: ['E-Commerce', 'Mobile Money', 'Wave', 'Orange Money', 'Stripe'],
    designDna: {
      primaryColor: '#0d9488',
      secondaryColor: '#f59e0b',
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
        title: 'Boutique Produit',
        slug: 'produit',
        isHomePage: true,
        seoTitle: 'Produit Vedette | Commander en Ligne par Mobile Money & CB',
        seoDescription: 'Profitez de notre offre exclusive avec livraison rapide et paiement sécurisé via Wave, Orange Money et CB.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'store-hero',
              type: 'hero',
              title: 'La solution haut de gamme pensée pour votre quotidien',
              tagline: 'Offre Spéciale de Lancement — Stock Limité',
              description: 'Commandez dès aujourd’hui et réglez en toute sécurité avec votre compte Wave, Orange Money ou Carte Bancaire.',
              contentJson: {
                ctaPrimaryText: 'Commander maintenant — Paiement Sécurisé',
                ctaPrimaryLink: '#checkout',
                badgeText: '🚚 Livraison express sous 24/48h garantie',
              },
            },
            {
              id: 'store-pricing',
              type: 'pricing',
              title: 'Choisissez votre formule avantageuse',
              contentJson: {
                plans: [
                  {
                    name: 'Pack Découverte (1 unité)',
                    price: '25 000 FCFA',
                    desc: 'Idéal pour tester le produit et constater les premiers bienfaits.',
                    features: ['1 Produit Certifié', 'Notice complète d’utilisation', 'Livraison standard', 'Support WhatsApp dédié'],
                  },
                  {
                    name: 'Pack Recommandé (2 unités + 1 Offert)',
                    price: '50 000 FCFA',
                    highlight: true,
                    desc: 'Notre formule la plus plébiscitée par nos clients fidèles.',
                    features: ['3 Produits (2 achetés + 1 Offert)', 'Livraison Express Gratuite', 'Accès Espace Membre VIP', 'Garantie Satisfait ou Remboursé 30j'],
                  },
                ],
              },
            },
            {
              id: 'store-form',
              type: 'form',
              title: 'Validez votre commande en 1 minute',
              tagline: 'Paiement direct par Wave, Orange Money, MTN MoMo ou Stripe',
              contentJson: {
                fields: [
                  { name: 'name', label: 'Nom & Prénom', type: 'text', required: true },
                  { name: 'phone', label: 'Téléphone de livraison', type: 'tel', required: true },
                  { name: 'address', label: 'Adresse ou quartier de livraison', type: 'text', required: true },
                  { name: 'paymentMethod', label: 'Moyen de paiement souhaité (Wave / Orange / MTN / CB)', type: 'text', required: true },
                ],
                submitText: 'Confirmer ma commande & Payer',
                successMessage: 'Commande enregistrée avec succès ! Notre équipe logistique vous contacte pour la livraison.',
              },
            },
            {
              id: 'store-footer',
              type: 'footer',
              contentJson: {
                companyName: 'Syncrolum Commerce Direct',
                legalNotice: 'Paiements cryptés 256-bit. Transactions opérées par Bictorys & Stripe.',
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: 'tpl-academy-portal',
    name: 'Portail Académie & Espace Membres VIP',
    slug: 'academie-membres-vip',
    niche: 'Formation en Ligne & Coaching',
    category: 'EDUCATION',
    projectType: 'MEMBERSHIP_PORTAL',
    description:
      'Présentation premium d’un programme d’apprentissage avec modules détaillés, profil formateur, certifications et passerelle directe vers le portail client Syncrolum.',
    tags: ['Formation', 'LMS', 'Membres', 'Certificats', 'Coaching'],
    designDna: {
      primaryColor: '#0d9488',
      secondaryColor: '#10b981',
      backgroundColor: '#ffffff',
      surfaceColor: '#f8fafc',
      textColor: '#0f172a',
      textMuted: '#64748b',
      fontFamily: 'Outfit',
      borderRadius: '0.75rem',
      style: 'modern-clean',
    },
    pages: [
      {
        title: 'Programme',
        slug: 'programme',
        isHomePage: true,
        seoTitle: 'Académie d’Excellence | Formez-vous aux Compétences Clés',
        seoDescription: 'Accédez à nos cursus certifiants avec vidéos HD, ateliers pratiques et communauté privée d’entraide.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'academy-hero',
              type: 'hero',
              title: 'Développez des compétences d’élite et certifiez votre savoir-faire',
              tagline: 'Programme Certifiant Haute Performance',
              description: 'Une formation structurée étape par étape pour maîtriser les outils modernes et faire décoller votre carrière.',
              contentJson: {
                ctaPrimaryText: 'Rejoindre la promotion en cours',
                ctaPrimaryLink: '#inscription',
                badgeText: '🎓 98 % de taux de réussite aux certifications',
              },
            },
            {
              id: 'academy-features',
              type: 'features',
              title: 'Le programme de votre formation',
              contentJson: {
                features: [
                  {
                    icon: 'BookOpen',
                    title: 'Module 1 : Fondations Stratégiques',
                    desc: 'Comprendre les leviers de réussite et installer votre environnement de travail optimal.',
                  },
                  {
                    icon: 'Zap',
                    title: 'Module 2 : Mise en Pratique & Automatisation',
                    desc: 'Créer vos premiers tunnels, configurer vos campagnes et automatiser vos flux.',
                  },
                  {
                    icon: 'Award',
                    title: 'Module 3 : Certification & Passage à l’Échelle',
                    desc: 'Examen pratique, délivrance de votre certificat vérifiable et intégration au réseau des diplômés.',
                  },
                ],
              },
            },
            {
              id: 'academy-footer',
              type: 'footer',
              contentJson: {
                companyName: 'Syncrolum Academy Online',
                legalNotice: 'Accès portail membre géré par Syncrolum Memberships LMS 2.0.',
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: 'tpl-saas-estimate-app',
    name: 'Application Métier SaaS de Devis & ROI',
    slug: 'saas-calculateur-devis',
    niche: 'Logiciels & Outils Métier Interactifs',
    category: 'SAAS',
    projectType: 'WEB_APP',
    description:
      'Simulateur interactif pour entreprises permettant aux prospects d’estimer leur gain de temps, leur budget projet et d’exporter un devis instantané.',
    tags: ['SaaS', 'Devis', 'Calculatrice', 'Interactif', 'ROI'],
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
        title: 'Simulateur',
        slug: 'simulateur',
        isHomePage: true,
        seoTitle: 'Simulateur de Devis & Calculateur ROI en Ligne',
        seoDescription: 'Estimez en temps réel le coût de votre projet et le retour sur investissement attendu.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'saas-hero',
              type: 'hero',
              title: 'Calculez votre rentabilité et obtenez une estimation immédiate',
              tagline: 'Outil de Simulation Métier Interactif',
              description: 'Renseignez vos volumes actuels et visualisez instantanément les économies réalisables grâce à notre solution logicielle.',
              contentJson: {
                ctaPrimaryText: 'Lancer la simulation',
                ctaPrimaryLink: '#calculateur',
                badgeText: '⚙️ Données actualisées en direct',
              },
            },
            {
              id: 'saas-footer',
              type: 'footer',
              contentJson: {
                companyName: 'Syncrolum SaaS Solutions',
                legalNotice: 'Simulations à titre indicatif selon les barèmes en vigueur.',
              },
            },
          ],
        },
      },
    ],
  },
  {
    id: 'tpl-webinar-calendar',
    name: 'Webinaire & Réservation Calendrier Direct',
    slug: 'webinaire-reservation-calendrier',
    niche: 'Événements, Conférences & Masterclasses',
    category: 'EVENTS',
    projectType: 'FUNNEL',
    description:
      'Tunnel d’inscription à un événement en ligne avec intégration en direct du Calendrier Syncrolum, fiches des conférenciers et confirmation automatique par email/SMS.',
    tags: ['Webinaire', 'Calendrier', 'Rendez-vous', 'Masterclass', 'SMS'],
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
        title: 'Inscription',
        slug: 'inscription',
        isHomePage: true,
        seoTitle: 'Masterclass Exclusive | Réservez Votre Créneau en Direct',
        seoDescription: 'Participez à notre conférence en direct et échangez avec nos experts. Inscription gratuite.',
        layoutTree: {
          version: '1.0',
          nodes: [
            {
              id: 'webinar-hero',
              type: 'hero',
              title: 'Masterclass en Direct : Maîtriser les Clés du Succès Digital',
              tagline: 'Conférence Exclusive — Nombre de Connexions Restreint',
              description: 'Rejoignez-nous en direct pour découvrir les stratégies concrètes applicables dès ce soir à votre activité.',
              contentJson: {
                ctaPrimaryText: 'Réserver ma place gratuite',
                ctaPrimaryLink: '#calendrier',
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
                  { name: 'phone', label: 'Votre numéro pour le rappel SMS', type: 'tel', required: true },
                ],
                submitText: 'Bloquer mon accès à la conférence',
                successMessage: 'Votre accès est confirmé ! Vérifiez votre boîte mail pour ajouter l’événement à votre agenda.',
              },
            },
            {
              id: 'webinar-footer',
              type: 'footer',
              contentJson: {
                companyName: 'Syncrolum Live Events',
                legalNotice: 'Événement interactif hébergé sur les infrastructures Syncrolum.',
              },
            },
          ],
        },
      },
    ],
  },
];
