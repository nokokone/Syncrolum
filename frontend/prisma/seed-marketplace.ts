import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function seedMarketplace() {
  console.log('🌱 Starting Marketplace Ecosystem Seeding...');

  // 1. SEED MARKETPLACE APPS
  const apps = [
    {
      slug: 'walletpush',
      name: 'WalletPush',
      tagline: 'Passes mobiles Apple Wallet & Google Wallet pour fidélité client.',
      description:
        'Transformez vos programmes de fidélité, billets d’événements et cartes membres en passes numériques intégrés directement dans Apple Wallet et Google Wallet. Envoyez des notifications push géolocalisées sur le smartphone de vos clients sans passer par les SMS.',
      category: 'MARKETING_AUTOMATION',
      collection: 'TRENDING',
      developerName: 'PushLab Technologies',
      pricingType: 'FREE',
      priceCents: 0,
      developerPriceCents: 0,
      whiteLabelVerified: true,
      rating: 4.9,
      reviewsCount: 128,
      permissions: [
        'Accès en lecture et écriture aux contacts',
        'Gestion des cartes et passes digitaux',
        'Envoi de notifications push mobile',
      ],
      screenshots: [
        'https://images.unsplash.com/photo-1556742049-0a67c5574f73?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=800&q=80',
      ],
    },
    {
      slug: 'sms-sim',
      name: 'SMS SIM Connect',
      tagline: 'Connectez vos cartes SIM locales pour des SMS à tarif national.',
      description:
        'Passezelle matérielle et logicielle pour transformer des smartphones Android et modems GSM en serveurs d’envoi de SMS locaux. Économisez jusqu’à 80% sur vos coûts de communication en Côte d’Ivoire, Sénégal, France et dans toute la zone UEMOA.',
      category: 'CALLING',
      collection: 'RECOMMENDED',
      developerName: 'Telecom Gateway Labs',
      pricingType: 'FREE',
      priceCents: 0,
      developerPriceCents: 0,
      whiteLabelVerified: true,
      rating: 4.8,
      reviewsCount: 94,
      permissions: [
        'Accès aux numéros de téléphone du CRM',
        'Envoi et réception de SMS',
        'Statut de délivrabilité en temps réel',
      ],
      screenshots: [
        'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80',
      ],
    },
    {
      slug: 'wasender-pro',
      name: 'WaSender Pro',
      tagline: 'Intégration WhatsApp Business multi-agents et automatisations CRM.',
      description:
        'Solution officielle pour connecter un ou plusieurs numéros WhatsApp Business à Syncrolum. Vos équipes répondent depuis la boîte unifiée, avec modèles pré-approuvés, pièces jointes et déclencheurs de workflows avancés.',
      category: 'CRM',
      collection: 'ESSENTIALS',
      developerName: 'WaSender Cloud',
      pricingType: 'FREE',
      priceCents: 0,
      developerPriceCents: 0,
      whiteLabelVerified: true,
      rating: 5.0,
      reviewsCount: 312,
      permissions: [
        'Lecture et envoi de messages WhatsApp',
        'Création automatique de contacts CRM',
        'Synchronisation de l’historique des conversations',
      ],
      screenshots: [
        'https://images.unsplash.com/photo-1611746872915-64382b5c76da?auto=format&fit=crop&w=800&q=80',
      ],
    },
    {
      slug: 'saspay-connect',
      name: 'SasPay Connect',
      tagline: 'Paiements Mobile Money instantanés (Wave, Orange Money, MTN MoMo).',
      description:
        'Connectez la passerelle de paiement SasPay à vos formulaires, factures et tunnels de vente. Génération automatique de QR Codes et liens de paiement instantanés avec rapprochement bancaire direct.',
      category: 'ACCOUNTING_PAYMENTS',
      collection: 'ESSENTIALS',
      developerName: 'SasPay Fintech',
      pricingType: 'FREE',
      priceCents: 0,
      developerPriceCents: 0,
      whiteLabelVerified: true,
      rating: 4.9,
      reviewsCount: 204,
      permissions: [
        'Gestion des factures et liens de paiement',
        'Réception des webhooks de confirmation de paiement',
        'Mise à jour automatique du statut des commandes',
      ],
      screenshots: [
        'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=800&q=80',
      ],
    },
    {
      slug: 'n8n-sync',
      name: 'n8n Workflow Sync',
      tagline: 'Orchestrateur open-source n8n synchronisé avec vos déclencheurs CRM.',
      description:
        'Exécutez des scénarios n8n directement lors d’un changement d’étape d’opportunité, d’un nouveau tag ou d’un formulaire complété. Plus de 400 intégrations externes sans frais par opération.',
      category: 'MARKETING_AUTOMATION',
      collection: 'TRENDING',
      developerName: 'OpenFlow Studio',
      pricingType: 'FREE',
      priceCents: 0,
      developerPriceCents: 0,
      whiteLabelVerified: true,
      rating: 4.7,
      reviewsCount: 88,
      permissions: [
        'Écoute de tous les déclencheurs de workflows',
        'Exécution de requêtes API sortantes',
        'Mise à jour des champs personnalisés de contacts',
      ],
      screenshots: [
        'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80',
      ],
    },
    {
      slug: 'meta-capi-gateway',
      name: 'Meta CAPI Gateway',
      tagline: 'API de conversions Meta Facebook Ads côté serveur sans perte de données.',
      description:
        'Envoyez les événements de conversion de vos tunnels (leads qualifiés, rendez-vous confirmés, achats) directement aux serveurs de Meta pour contourner iOS 14+ et les bloqueurs de publicité.',
      category: 'ADVERTISING',
      collection: 'ESSENTIALS',
      developerName: 'AdMetrics Lab',
      pricingType: 'FREE',
      priceCents: 0,
      developerPriceCents: 0,
      whiteLabelVerified: true,
      rating: 4.9,
      reviewsCount: 156,
      permissions: [
        'Accès aux événements de conversion des tunnels',
        'Chiffrement SHA256 des données client',
        'Envoi direct à Meta Graph API',
      ],
      screenshots: [
        'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80',
      ],
    },
    {
      slug: 'voice-agent-ai',
      name: 'Voice Agent AI Pro',
      tagline: 'Agent vocal intelligent pour qualifier les prospects et fixer des rendez-vous.',
      description:
        'Votre réceptionniste IA conversationnelle disponible 24h/24 et 7j/7. Capable de décrocher en moins de 3 secondes, répondre aux questions fréquentes et réserver un créneau directement dans le calendrier.',
      category: 'CALLING',
      collection: 'TRENDING',
      developerName: 'Syncrolum AI Studio',
      pricingType: 'FREEMIUM',
      priceCents: 4900,
      developerPriceCents: 4900,
      whiteLabelVerified: true,
      rating: 5.0,
      reviewsCount: 76,
      permissions: [
        'Accès aux appels téléphoniques entrants et sortants',
        'Lecture et écriture sur les calendriers',
        'Enregistrement et transcription des appels',
      ],
      screenshots: [
        'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80',
      ],
    },
    {
      slug: 'ecom-bridge',
      name: 'Shopify & WooCommerce Bridge',
      tagline: 'Synchronisation bidirectionnelle de vos boutiques et commandes e-commerce.',
      description:
        'Connectez vos catalogues produits, commandes et fiches clients. Déclenchez des relances d’abandons de panier par WhatsApp ou SMS et augmentez immédiatement votre taux de conversion.',
      category: 'ECOMMERCE',
      collection: 'RECOMMENDED',
      developerName: 'CommerceBridge Dev',
      pricingType: 'FREE',
      priceCents: 0,
      developerPriceCents: 0,
      whiteLabelVerified: true,
      rating: 4.8,
      reviewsCount: 110,
      permissions: [
        'Lecture des commandes et paniers',
        'Mise à jour des fiches clients',
        'Suivi du statut de livraison',
      ],
      screenshots: [
        'https://images.unsplash.com/photo-1556740758-90de374c12ad?auto=format&fit=crop&w=800&q=80',
      ],
    },
  ];

  for (const app of apps) {
    await prisma.marketplaceApp.upsert({
      where: { slug: app.slug },
      create: app,
      update: app,
    });
  }
  console.log(`✅ ${apps.length} Marketplace Apps seeded.`);

  // 2. SEED AGENCY SERVICE OFFERS
  const services = [
    {
      slug: 'setup-account-pro',
      category: 'SETUP_SERVICES',
      title: 'Configuration avancée de compte',
      badge: 'Recommandé',
      tagline: 'Déléguez l’installation complète de votre espace Syncrolum par nos architectes.',
      description:
        'Paramétrage complet de vos domaines et serveurs d’envoi, raccordement de vos numéros WhatsApp et passerelles de paiement, import de contacts et session de coaching privé de 2 heures.',
      priceCents: 49900,
      billingPeriod: 'ONCE',
      features: [
        'Configuration DNS & domaines personnalisés',
        'Connexion WhatsApp Business & passerelle SMS',
        'Paramétrage passerelles de paiement (Stripe / SasPay)',
        'Mise en place de 2 tunnels et 1 formulaire',
        'Session de coaching live 2h avec un expert Syncrolum',
      ],
    },
    {
      slug: 'whitelabel-mobile-monthly',
      category: 'WHITELABEL_MOBILE',
      title: 'Application Mobile Marque Blanche — Mensuel',
      badge: null,
      tagline: 'Votre propre application native iOS & Android sans engagement de durée.',
      description:
        'Application native 100% à vos couleurs publiée sur vos comptes Apple App Store et Google Play Console avec mises à jour automatiques.',
      priceCents: 34900,
      billingPeriod: 'MONTHLY',
      features: [
        '100% à votre logo et vos couleurs',
        'Comptes développeur Apple et Google dédiés',
        'Notifications push illimitées à votre nom',
        'Mises à jour automatiques du code source',
        'Support technique dédié prioritaire',
      ],
    },
    {
      slug: 'whitelabel-mobile-quarterly',
      category: 'WHITELABEL_MOBILE',
      title: 'Application Mobile Marque Blanche — Trimestriel',
      badge: 'Économisez 20%',
      tagline: 'La formule optimale pour pérenniser votre marque mobile avec assistance VIP.',
      description:
        'Notre offre la plus populaire pour lancer votre application mobile au meilleur coût avec publication prioritaire sous 48h ouvrées.',
      priceCents: 89700,
      billingPeriod: 'QUARTERLY',
      features: [
        'Toutes les garanties de la formule mensuelle',
        'Économisez 150 $ par an',
        'Compilation et publication prioritaires sous 48h',
        'Canal Slack / WhatsApp direct avec notre équipe mobile',
      ],
    },
    {
      slug: 'whitelabel-zapier-make',
      category: 'WHITELABEL_MOBILE',
      title: 'Whitelabel Zapier & Make Connect',
      badge: 'Exclusivité',
      tagline: 'Votre propre connecteur public certifié sur Zapier et Make.',
      description:
        'Permettez à vos clients d’intégrer leurs applications tierces en recherchant directement le nom de votre agence sur les annuaires Zapier et Make.com.',
      priceCents: 99000,
      billingPeriod: 'ONCE',
      features: [
        'App Zapier officielle à votre nom',
        'App Make.com officielle à votre nom',
        'Validation par les équipes Zapier & Make',
        '1 an de maintenance API inclus',
      ],
    },
    {
      slug: 'ai-voice-cloning-platform',
      category: 'AI_AGENTS_PLATFORM',
      title: 'Plateforme d’Agents IA Vocaux & Téléphoniques',
      badge: 'Nouveau',
      tagline: 'Déployez des réceptionnistes IA ultra-réalistes formés sur votre activité.',
      description:
        'Agents conversationnels capables de traiter des appels entrants et sortants simultanés, de vérifier la disponibilité et de synchroniser le CRM instantanément.',
      priceCents: 79900,
      billingPeriod: 'MONTHLY',
      features: [
        'Jusqu’à 50 appels téléphoniques simultanés',
        'Clonage de voix naturelle haute définition',
        'Base de connaissances RAG illimitée',
        'Détection d’intention et routage intelligent',
      ],
    },
  ];

  for (const s of services) {
    await prisma.agencyServiceOffer.upsert({
      where: { slug: s.slug },
      create: s,
      update: s,
    });
  }
  console.log(`✅ ${services.length} Agency Service Offers seeded.`);

  // 3. SEED TEMPLATE LIBRARY ITEMS
  const templates = [
    {
      assetType: 'FUNNEL',
      title: 'Tunnel Prise de Rendez-vous Coach & Consultant',
      category: 'Coaching',
      subType: 'Capture + Calendrier',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=600&q=80',
      status: 'PUBLISHED',
      payload: { steps: ['Landing Page', 'Choix du créneau', 'Confirmation'] },
    },
    {
      assetType: 'FUNNEL',
      title: 'Tunnel Capture Lead Immobilier Haut de Gamme',
      category: 'Immobilier',
      subType: 'Estimation en ligne',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=600&q=80',
      status: 'PUBLISHED',
      payload: { steps: ['Questionnaire 4 étapes', 'Page de résultat', 'Appel découverte'] },
    },
    {
      assetType: 'FUNNEL',
      title: 'Webinaire Evergreen Vente SaaS & Formations',
      category: 'Logiciel',
      subType: 'Vente directe',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=600&q=80',
      status: 'DRAFT',
      payload: { steps: ['Inscription webinaire', 'Salle de diffusion', 'Offre limitée'] },
    },
    {
      assetType: 'WEBSITE',
      title: 'Site Vitrine Agence Marketing 360',
      category: 'Agence',
      subType: 'Multi-pages',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=600&q=80',
      status: 'PUBLISHED',
      payload: { pages: ['Accueil', 'Services', 'Études de cas', 'Contact'] },
    },
    {
      assetType: 'WEBSITE',
      title: 'Site Clinique Médicale & Centre Dentaire',
      category: 'Santé',
      subType: 'Rendez-vous Doctolib sync',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=600&q=80',
      status: 'PUBLISHED',
      payload: { pages: ['Accueil', 'Équipe', 'Tarifs & Soins', 'Prise de RDV'] },
    },
    {
      assetType: 'EMAIL',
      title: 'Séquence Nurturing Bienvenue (5 Emails)',
      category: 'Emailing',
      subType: 'Automatisation',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1557200134-90327ee9fafa?auto=format&fit=crop&w=600&q=80',
      status: 'PUBLISHED',
      payload: { emailsCount: 5, trigger: 'Nouveau lead' },
    },
    {
      assetType: 'SOCIAL_PLANNER',
      title: 'Calendrier Editorial 30 Jours B2B LinkedIn',
      category: 'Réseaux Sociaux',
      subType: 'Publications programmées',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=600&q=80',
      status: 'PUBLISHED',
      payload: { postsCount: 30 },
    },
    {
      assetType: 'FORM',
      title: 'Formulaire de Qualification Multi-Étapes avec Scoring',
      category: 'Lead Gen',
      subType: 'Formulaire dynamique',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80',
      status: 'PUBLISHED',
      payload: { fields: 6, scoringEnabled: true },
    },
    {
      assetType: 'SURVEY',
      title: 'Enquête de Satisfaction Client & Score NPS',
      category: 'Fidélisation',
      subType: 'Sondage post-achat',
      thumbnailUrl:
        'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=600&q=80',
      status: 'PUBLISHED',
      payload: { npsCalculation: true },
    },
  ];

  for (const t of templates) {
    const existing = await prisma.templateLibraryItem.findFirst({
      where: { title: t.title, assetType: t.assetType },
    });
    if (!existing) {
      await prisma.templateLibraryItem.create({ data: t });
    }
  }
  console.log(`✅ ${templates.length} Templates seeded.`);

  // 4. SEED PARTNER PROFILES
  const partners = [
    {
      name: 'Agence WebBoost Digital',
      tier: 'CERTIFIED',
      industries: ['E-commerce', 'SaaS', 'Immobilier'],
      services: ['Création de tunnels', 'Automatisation n8n', 'Meta Ads'],
      bio: 'Cabinet certifié Syncrolum accompagnant les agences dans l’onboarding technique et l’optimisation du MRR de leurs sous-comptes.',
      website: 'https://webboost-digital.com',
      avatarUrl:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
      email: 'contact@webboost-digital.com',
      rating: 4.9,
      completedJobsCount: 42,
    },
    {
      name: 'FlowAutomate Studio',
      tier: 'PARTNER',
      industries: ['B2B', 'Santé', 'Éducation'],
      services: ['WhatsApp CRM', 'Passerelles SMS SIM', 'Intégrations API'],
      bio: 'Spécialistes reconnus de l’automatisation conversationnelle en Afrique de l’Ouest et Europe francophone.',
      website: 'https://flowautomate.io',
      avatarUrl:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
      email: 'hello@flowautomate.io',
      rating: 4.8,
      completedJobsCount: 28,
    },
    {
      name: 'Nexus Scale Consulting',
      tier: 'AFFILIATE',
      industries: ['Formation', 'Coaching'],
      services: ['Configurateur SaaS', 'Stratégie Offre', 'Webinaires'],
      bio: 'Accompagnement des prestataires de services pour packager leur expertise en abonnements récurrents via le Mode Agence Syncrolum.',
      website: 'https://nexusscale.agency',
      avatarUrl:
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
      email: 'partner@nexusscale.agency',
      rating: 4.7,
      completedJobsCount: 16,
    },
  ];

  for (const p of partners) {
    const existing = await prisma.partnerProfile.findFirst({
      where: { name: p.name },
    });
    if (!existing) {
      await prisma.partnerProfile.create({ data: p });
    }
  }
  console.log(`✅ ${partners.length} Partner Profiles seeded.`);

  // 5. SEED IDEA BOARDS & POSTS
  const boards = [
    {
      key: 'crm',
      name: 'CRM & Fiches Contacts',
      description: 'Suggestions sur la gestion des contacts, segmentation et scoring.',
      icon: 'Users',
    },
    {
      key: 'conversations',
      name: 'Conversations & Messagerie',
      description: 'WhatsApp, SMS, Email et boîte de réception centralisée.',
      icon: 'MessageSquare',
    },
    {
      key: 'automations',
      name: 'Automatisations & Workflows',
      description: 'Déclencheurs d’actions, conditions et intégrations externes.',
      icon: 'Zap',
    },
    {
      key: 'calendars',
      name: 'Calendriers & Prise de RDV',
      description: 'Plannings partagés, synchronisation et rappels automatiques.',
      icon: 'Calendar',
    },
    {
      key: 'mobile-app',
      name: 'Application Mobile',
      description: 'Expérience smartphone iOS & Android et mode hors-ligne.',
      icon: 'Smartphone',
    },
    {
      key: 'reputation',
      name: 'Avis & Réputation',
      description: 'Widgets de témoignages, Google Business et modération IA.',
      icon: 'Star',
    },
    {
      key: 'billing',
      name: 'Paiements & Facturation',
      description: 'Factures récurrentes, passerelles Mobile Money et abonnements.',
      icon: 'CreditCard',
    },
  ];

  for (const b of boards) {
    await prisma.ideaBoard.upsert({
      where: { key: b.key },
      create: { ...b, postsCount: 0 },
      update: b,
    });
  }

  // Initial Posts for Kanban Roadmap
  const posts = [
    {
      boardKey: 'conversations',
      title: 'Traduction automatique en temps réel des messages entrants WhatsApp',
      details:
        'Permettre aux équipes de répondre en français avec traduction instantanée dans la langue du client étranger.',
      status: 'IN_PROGRESS',
      votesCount: 34,
      authorId: 'usr_community_1',
    },
    {
      boardKey: 'crm',
      title: 'Détection intelligente des doublons par numéro WhatsApp normalisé',
      details:
        'Fusionner automatiquement les fiches contacts lors d’un premier échange WhatsApp entrant si le numéro correspond.',
      status: 'PLANNED',
      votesCount: 28,
      authorId: 'usr_community_2',
    },
    {
      boardKey: 'mobile-app',
      title: 'Prise en charge du mode sombre natif iOS 18 et Android 14',
      details: 'Adapter le thème de l’application mobile aux préférences système du smartphone.',
      status: 'COMPLETE',
      votesCount: 45,
      authorId: 'usr_community_3',
    },
    {
      boardKey: 'automations',
      title: 'Action native d’envoi de message vocal pré-enregistré par WhatsApp',
      details: 'Déclencher l’envoi d’une note vocale audio personnalisée à l’étape deal gagné.',
      status: 'UNDER_REVIEW',
      votesCount: 19,
      authorId: 'usr_community_4',
    },
    {
      boardKey: 'billing',
      title: 'Paiement en plusieurs fois (3x sans frais) via SasPay Mobile Money',
      details:
        'Offrir le fractionnement de paiement sur les offres haut de gamme pour les clients en Afrique de l’Ouest.',
      status: 'PLANNED',
      votesCount: 52,
      authorId: 'usr_community_5',
    },
  ];

  for (const post of posts) {
    const existing = await prisma.ideaPost.findFirst({
      where: { title: post.title, boardKey: post.boardKey },
    });
    if (!existing) {
      await prisma.ideaPost.create({ data: post });
      await prisma.ideaBoard.update({
        where: { key: post.boardKey },
        data: { postsCount: { increment: 1 } },
      });
    }
  }
  console.log(`✅ ${posts.length} Idea Posts seeded for Roadmap.`);
  console.log('🎉 Marketplace Ecosystem Seeding completed successfully!');
}

if (require.main === module) {
  seedMarketplace()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
