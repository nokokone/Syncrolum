/**
 * Syncrolum Sites 2.0 - Catalogue Officiel de Vrais Templates Fonctionnels
 * Conforme à la charte Syncrolum (Vert/Teal & Blanc) et 100 % en français.
 * 4 Tunnels (FUNNEL), 3 Sites Web (WEBSITE), 2 Boutiques (STORE), 1 Blog (BLOG)
 */

export interface TemplatePageDef {
  name: string;
  path: string;
  order: number;
  contentJson: any[];
}

export interface TemplatePostDef {
  title: string;
  slug: string;
  contentHtml: string;
  categories: string[];
  authorName: string;
  wordCount: number;
  status: 'PUBLISHED';
}

export interface SiteTemplateItem {
  id: string;
  name: string;
  kind: 'TUNNEL' | 'WEBSITE' | 'STORE' | 'BLOG';
  category: string;
  description: string;
  badges: string[];
  thumbnailUrl?: string;
  pages?: TemplatePageDef[];
  posts?: TemplatePostDef[];
}

// ──────────────────────────────────────────────────────────
// Helper pour générer des blocs et sections typés
// ──────────────────────────────────────────────────────────
function el(type: string, props: Record<string, any>) {
  return {
    id: `el_${Math.random().toString(36).slice(2, 9)}`,
    type,
    props: {
      textAlign: 'center',
      color: '#0f172a',
      ...props,
    },
  };
}

function sec(name: string, bg: string, elements: any[], paddingY = '64px') {
  return {
    id: `sec_${Math.random().toString(36).slice(2, 9)}`,
    name,
    styles: {
      backgroundColor: bg,
      paddingTop: paddingY,
      paddingBottom: paddingY,
    },
    rows: [
      {
        id: `row_${Math.random().toString(36).slice(2, 9)}`,
        columns: [
          {
            id: `col_${Math.random().toString(36).slice(2, 9)}`,
            width: 12,
            elements,
          },
        ],
      },
    ],
  };
}

function gridSec(name: string, bg: string, cols: any[][], paddingY = '64px') {
  return {
    id: `sec_${Math.random().toString(36).slice(2, 9)}`,
    name,
    styles: {
      backgroundColor: bg,
      paddingTop: paddingY,
      paddingBottom: paddingY,
    },
    rows: [
      {
        id: `row_${Math.random().toString(36).slice(2, 9)}`,
        columns: cols.map((colElements) => ({
          id: `col_${Math.random().toString(36).slice(2, 9)}`,
          width: Math.floor(12 / cols.length),
          elements: colElements,
        })),
      },
    ],
  };
}

// ──────────────────────────────────────────────────────────
// 1. TUNNELS DE VENTE (FUNNELS)
// ──────────────────────────────────────────────────────────

// 1.1 Tunnel Recrutement & Duplication MLM (3 étapes)
const mlmDuplicationPages: TemplatePageDef[] = [
  {
    name: 'Page de Capture (Opt-in)',
    path: '/capture',
    order: 0,
    contentJson: [
      sec('Héros Capture', '#ffffff', [
        el('HEADING', {
          text: 'Découvrez la Méthode Exacte pour Recruter 15 à 30 Filleuls Qualifiés par Mois en Pilote Automatique',
          color: '#0f172a',
          fontSize: '32px',
        }),
        el('PARAGRAPH', {
          text: 'Sans harceler vos proches, sans listes de contacts interminables et 100 % adapté aux marchés francophones.',
          color: '#475569',
        }),
        el('VIDEO', {
          videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          text: 'Vidéo de démonstration du système de duplication MLM',
        }),
        el('FORM', {
          text: 'Formulaire Accès Immédiat : Prénom, Email, WhatsApp',
          buttonText: 'Accéder à la présentation privée →',
          fields: ['name', 'email', 'whatsapp'],
        }),
      ]),
      gridSec('Bénéfices Clés', '#f8fafc', [
        [
          el('HEADING', { text: '⚡ Duplication Clé en Main', fontSize: '18px' }),
          el('PARAGRAPH', {
            text: 'Un système que chaque membre de votre équipe peut répliquer en moins de 10 minutes chrono.',
          }),
        ],
        [
          el('HEADING', { text: '📲 Intégration WhatsApp', fontSize: '18px' }),
          el('PARAGRAPH', {
            text: 'Capturez les coordonnées WhatsApp et déclenchez des relances automatisées instantanément.',
          }),
        ],
        [
          el('HEADING', { text: '🌍 Écosystème Afrique & Monde', fontSize: '18px' }),
          el('PARAGRAPH', {
            text: 'Parfaitement calibré pour les paiements Mobile Money (Wave, Orange, MTN) et CB internationales.',
          }),
        ],
      ]),
    ],
  },
  {
    name: 'Présentation & Prise de RDV',
    path: '/presentation',
    order: 1,
    contentJson: [
      sec('Héros Présentation', '#ffffff', [
        el('HEADING', {
          text: 'Masterclass Complète : Le Plan de Rémunération et la Stratégie 90 Jours',
          color: '#0f172a',
        }),
        el('PARAGRAPH', {
          text: 'Regardez cette vidéo attentivement avant de réserver votre appel d’alignement avec l’un de nos leaders.',
          color: '#475569',
        }),
        el('VIDEO', {
          videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          text: 'Présentation complète de l’opportunité d’affaires',
        }),
        el('BUTTON', {
          text: 'Réserver mon appel de qualification sur WhatsApp →',
          buttonUrl:
            'https://wa.me/?text=Bonjour,%20je%20souhaite%20rejoindre%20votre%20équipe%20MLM',
          backgroundColor: '#0d9488',
        }),
      ]),
      sec('Témoignages & Preuves Sociales', '#f8fafc', [
        el('HEADING', {
          text: 'Ils ont transformé leur activité grâce à notre système',
          fontSize: '24px',
        }),
        el('PARAGRAPH', {
          text: '« En 60 jours, mon équipe est passée de 12 à 148 distributeurs actifs dans 4 pays. » — Fatou D., Abidjan',
        }),
      ]),
    ],
  },
  {
    name: 'Confirmation & Onboarding',
    path: '/merci',
    order: 2,
    contentJson: [
      sec('Remerciements', '#ffffff', [
        el('HEADING', {
          text: '🎉 Félicitations ! Votre demande a été enregistrée avec succès.',
          color: '#0d9488',
        }),
        el('PARAGRAPH', {
          text: 'Consultez dès maintenant vos messages WhatsApp ou votre boîte mail pour accéder à votre pack de bienvenue.',
          color: '#475569',
        }),
        el('BUTTON', {
          text: 'Rejoindre le Groupe VIP Télégram / WhatsApp →',
          buttonUrl: '#',
          backgroundColor: '#0d9488',
        }),
      ]),
    ],
  },
];

// 1.2 Tunnel Coaching & Consultation Haute Valeur (3 étapes)
const coachingHighTicketPages: TemplatePageDef[] = [
  {
    name: 'Opt-in & Étude de Cas',
    path: '/etude-de-cas',
    order: 0,
    contentJson: [
      sec('Héros Étude de Cas', '#ffffff', [
        el('HEADING', {
          text: 'Comment Générer 5 000 000 XOF à 15 000 000 XOF par Mois grâce à une Offre d’Accompagnement Signature',
          color: '#0f172a',
        }),
        el('PARAGRAPH', {
          text: 'Étude de cas exclusive réservée aux consultants, formateurs et prestataires de services ambitieux.',
          color: '#475569',
        }),
        el('VIDEO', {
          videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          text: 'Vidéo Étude de cas décortiquée pas à pas',
        }),
        el('BUTTON', {
          text: 'Postuler à une Session Stratégique Offerte (45 min) →',
          buttonUrl: '/reservation',
          backgroundColor: '#0d9488',
        }),
      ]),
    ],
  },
  {
    name: 'Page de Réservation & Qualification',
    path: '/reservation',
    order: 1,
    contentJson: [
      sec('Calendrier & Formulaire', '#ffffff', [
        el('HEADING', {
          text: 'Choisissez un créneau pour votre diagnostic stratégique offert',
          color: '#0f172a',
        }),
        el('PARAGRAPH', {
          text: 'Attention : nous n’acceptons que 5 nouveaux accompagnements par mois afin de garantir des résultats d’excellence.',
          color: '#e11d48',
        }),
        el('FORM', {
          text: 'Questionnaire de qualification : Chiffre d’affaires actuel, Objectif à 90 jours, Numéro WhatsApp',
          buttonText: 'Valider mon créneau et mes réponses →',
        }),
      ]),
    ],
  },
  {
    name: 'Confirmation de l’Appel',
    path: '/merci',
    order: 2,
    contentJson: [
      sec('Instructions Pré-Appel', '#ffffff', [
        el('HEADING', { text: 'Votre Session Stratégique est Confirmée !', color: '#0d9488' }),
        el('PARAGRAPH', {
          text: 'Veuillez bloquer ce créneau dans votre agenda. Assurez-vous d’être au calme sur ordinateur avec une connexion stable.',
        }),
        el('BUTTON', {
          text: 'Ajouter à Google Agenda / Outlook →',
          buttonUrl: '#',
          backgroundColor: '#0d9488',
        }),
      ]),
    ],
  },
];

// 1.3 Tunnel Vente Produit / Formation (3 étapes)
const productSalesPages: TemplatePageDef[] = [
  {
    name: 'Page de Vente Longue',
    path: '/offre',
    order: 0,
    contentJson: [
      sec('Héros Offre', '#ffffff', [
        el('HEADING', {
          text: 'La Méthode Ultime pour Développer Votre Business Digital Sans Erreurs',
          color: '#0f172a',
        }),
        el('PARAGRAPH', {
          text: 'Le programme pas à pas qui vous guide de 0 à vos premières ventes en ligne avec encaissement Mobile Money & CB.',
          color: '#475569',
        }),
        el('BUTTON', {
          text: 'Profiter de l’Offre Spéciale de Lancement (-50%) →',
          buttonUrl: '/checkout',
          backgroundColor: '#0d9488',
        }),
      ]),
      gridSec('Programme en 4 Modules', '#f8fafc', [
        [
          el('HEADING', { text: 'Module 1 : Fondations', fontSize: '18px' }),
          el('PARAGRAPH', {
            text: 'Positionnement stratégique, avatar client et offre irrésistible.',
          }),
        ],
        [
          el('HEADING', { text: 'Module 2 : Tunnels de Vente', fontSize: '18px' }),
          el('PARAGRAPH', {
            text: 'Création pas à pas de votre machine de conversion dans Syncrolum.',
          }),
        ],
        [
          el('HEADING', { text: 'Module 3 : Trafic & Publicités', fontSize: '18px' }),
          el('PARAGRAPH', {
            text: 'Meta Ads, TikTok & stratégies organiques WhatsApp à fort impact.',
          }),
        ],
      ]),
      sec('Garantie 30 Jours Satisfait ou Remboursé', '#ffffff', [
        el('HEADING', { text: '🛡️ Risque Zéro : 30 Jours pour Tester', fontSize: '22px' }),
        el('PARAGRAPH', {
          text: 'Si après avoir appliqué le plan d’action vous n’obtenez pas de résultats concrets, nous vous remboursons intégralement.',
        }),
        el('BUTTON', {
          text: 'Commander avec la Garantie 30 Jours →',
          buttonUrl: '/checkout',
          backgroundColor: '#0d9488',
        }),
      ]),
    ],
  },
  {
    name: 'Bon de Commande Sécurisé (Checkout)',
    path: '/checkout',
    order: 1,
    contentJson: [
      sec('Checkout Sécurisé', '#ffffff', [
        el('HEADING', { text: 'Finalisez Votre Inscription au Programme', color: '#0f172a' }),
        el('PRODUCT_CARD', {
          text: 'Pack Formation Complète + Accès Communauté VIP + Coaching Mensuel',
        }),
        el('PARAGRAPH', {
          text: 'Paiement 100% sécurisé via Wave, Orange Money, MTN MoMo, Free Money ou Carte Bancaire.',
          color: '#64748b',
        }),
      ]),
    ],
  },
  {
    name: 'Confirmation de Commande & Accès',
    path: '/confirmation',
    order: 2,
    contentJson: [
      sec('Accès Immédiat', '#ffffff', [
        el('HEADING', {
          text: '🎉 Bienvenue à bord ! Votre commande est validée.',
          color: '#0d9488',
        }),
        el('PARAGRAPH', {
          text: 'Vos accès personnels à la plateforme de formation ont été envoyés par email et SMS.',
        }),
        el('BUTTON', {
          text: 'Accéder à Mon Espace Membre →',
          buttonUrl: '/portal',
          backgroundColor: '#0d9488',
        }),
      ]),
    ],
  },
];

// 1.4 Tunnel Webinaire / Atelier en Direct (2 étapes)
const webinarFunnelPages: TemplatePageDef[] = [
  {
    name: 'Inscription Masterclass Webinaire',
    path: '/webinaire',
    order: 0,
    contentJson: [
      sec('Héros Webinaire avec Compteur', '#ffffff', [
        el('COUNTDOWN', {
          targetDate: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString(),
        }),
        el('HEADING', {
          text: 'Masterclass en Direct : Comment Bâtir un Réseau de Vente Automatisé en 2026',
          color: '#0f172a',
        }),
        el('PARAGRAPH', {
          text: 'Atelier interactif en ligne avec session de questions-réponses en direct. Nombre de places limité.',
          color: '#475569',
        }),
        el('FORM', {
          text: 'Formulaire d’inscription : Nom complet, Email, WhatsApp',
          buttonText: 'Réserver ma place gratuite en direct →',
          fields: ['name', 'email', 'whatsapp'],
        }),
      ]),
      gridSec('Au Programme de la Session', '#f8fafc', [
        [
          el('HEADING', { text: '1. Les Fuites du Funnel', fontSize: '18px' }),
          el('PARAGRAPH', { text: 'Pourquoi 90% des prospects quittent votre page sans acheter.' }),
        ],
        [
          el('HEADING', { text: '2. L’Automatisation WhatsApp', fontSize: '18px' }),
          el('PARAGRAPH', { text: 'Comment configurer des séquences qui convertissent 24h/24.' }),
        ],
        [
          el('HEADING', { text: '3. Les Passerelles Locales', fontSize: '18px' }),
          el('PARAGRAPH', { text: 'Lever le frein du paiement grâce à Wave et Orange Money.' }),
        ],
      ]),
    ],
  },
  {
    name: 'Confirmation & Rappel Webinaire',
    path: '/confirmation-webinaire',
    order: 1,
    contentJson: [
      sec('Rappel Webinaire', '#ffffff', [
        el('HEADING', { text: 'Votre Place est Réservée !', color: '#0d9488' }),
        el('PARAGRAPH', {
          text: 'Le lien d’accès privé Zoom vous a été envoyé. Rejoignez le groupe de rappel WhatsApp pour recevoir le support de cours.',
        }),
        el('BUTTON', {
          text: 'Rejoindre le Groupe de Rappel WhatsApp →',
          buttonUrl: 'https://wa.me/',
          backgroundColor: '#0d9488',
        }),
      ]),
    ],
  },
];

// ──────────────────────────────────────────────────────────
// 2. SITES WEB MULTI-PAGES (WEBSITES)
// ──────────────────────────────────────────────────────────

// 2.1 Agence Digitale & Marketing (4 pages)
const agencyWebsitePages: TemplatePageDef[] = [
  {
    name: 'Accueil',
    path: '/',
    order: 0,
    contentJson: [
      sec('Héros Agence', '#ffffff', [
        el('HEADING', {
          text: 'L’Agence de Croissance Digitale qui Développe Votre Chiffre d’Affaires',
          color: '#0f172a',
        }),
        el('PARAGRAPH', {
          text: 'Nous créons des tunnels de vente, des sites web haute performance et des campagnes de publicité rentables.',
          color: '#475569',
        }),
        el('BUTTON', {
          text: 'Demander un Audit Gratuit de Votre Activité →',
          buttonUrl: '/contact',
          backgroundColor: '#0d9488',
        }),
      ]),
      gridSec('Nos 3 Domaines d’Intervention', '#f8fafc', [
        [
          el('HEADING', { text: 'Tunnels & Taux de Conversion', fontSize: '18px' }),
          el('PARAGRAPH', {
            text: 'Design soigné et architecture optimisée pour convertir chaque clic en client.',
          }),
        ],
        [
          el('HEADING', { text: 'Publicité en Ligne (Ads)', fontSize: '18px' }),
          el('PARAGRAPH', {
            text: 'Campagnes Meta, Google & TikTok pilotées au retour sur investissement.',
          }),
        ],
        [
          el('HEADING', { text: 'Automatisation CRM & WhatsApp', fontSize: '18px' }),
          el('PARAGRAPH', {
            text: 'Intégration d’outils CRM et relances intelligentes multicanaux.',
          }),
        ],
      ]),
    ],
  },
  {
    name: 'Services',
    path: '/services',
    order: 1,
    contentJson: [
      sec('Détail des Services', '#ffffff', [
        el('HEADING', {
          text: 'Des Solutions Concrètes et Mesurables pour Votre Croissance',
          color: '#0f172a',
        }),
        el('PARAGRAPH', {
          text: 'Chaque projet est mené avec rigueur selon notre méthodologie agile en 4 étapes.',
        }),
      ]),
    ],
  },
  {
    name: 'Tarifs',
    path: '/tarifs',
    order: 2,
    contentJson: [
      gridSec('Grille Tarifaire', '#ffffff', [
        [
          el('HEADING', { text: 'Offre Starter', fontSize: '20px' }),
          el('PARAGRAPH', {
            text: 'Idéale pour lancer un premier tunnel de capture et valider une offre.',
          }),
          el('HEADING', { text: '250 000 XOF', color: '#0d9488' }),
          el('BUTTON', {
            text: 'Sélectionner Starter',
            buttonUrl: '/contact',
            backgroundColor: '#0d9488',
          }),
        ],
        [
          el('HEADING', { text: 'Offre Pro (Populaire)', fontSize: '20px' }),
          el('PARAGRAPH', { text: 'Tunnel complet + intégration CRM + passerelles de paiement.' }),
          el('HEADING', { text: '600 000 XOF', color: '#0d9488' }),
          el('BUTTON', {
            text: 'Sélectionner Pro',
            buttonUrl: '/contact',
            backgroundColor: '#0d9488',
          }),
        ],
        [
          el('HEADING', { text: 'Offre Entreprise', fontSize: '20px' }),
          el('PARAGRAPH', {
            text: 'Architecture sur mesure, automatisation poussée et accompagnement 3 mois.',
          }),
          el('HEADING', { text: 'Sur Devis', color: '#0d9488' }),
          el('BUTTON', {
            text: 'Nous Contacter',
            buttonUrl: '/contact',
            backgroundColor: '#0f172a',
          }),
        ],
      ]),
    ],
  },
  {
    name: 'Contact',
    path: '/contact',
    order: 3,
    contentJson: [
      sec('Contactez Notre Équipe', '#ffffff', [
        el('HEADING', { text: 'Parlons de Votre Prochain Palier de Croissance', color: '#0f172a' }),
        el('PARAGRAPH', {
          text: 'Remplissez le formulaire ci-dessous et recevez une réponse sous 24 heures ouvrées.',
        }),
        el('FORM', {
          text: 'Formulaire de Contact : Nom, Entreprise, Email, Téléphone WhatsApp, Projet',
          buttonText: 'Envoyer ma demande de devis →',
          fields: ['name', 'company', 'email', 'phone', 'message'],
        }),
      ]),
    ],
  },
];

// 2.2 Coach, Consultant & Formateur (4 pages)
const coachWebsitePages: TemplatePageDef[] = [
  {
    name: 'Accueil',
    path: '/',
    order: 0,
    contentJson: [
      sec('Héros Coach', '#ffffff', [
        el('HEADING', {
          text: 'Développez Votre Leadership, Vos Ventes et Votre Impact',
          color: '#0f172a',
        }),
        el('PARAGRAPH', {
          text: 'J’accompagne les entrepreneurs et dirigeants africains à structurer leur vision et débloquer leur potentiel.',
          color: '#475569',
        }),
        el('BUTTON', {
          text: 'Découvrir Mes Programmes d’Accompagnement →',
          buttonUrl: '/programmes',
          backgroundColor: '#0d9488',
        }),
      ]),
    ],
  },
  {
    name: 'À Propos',
    path: '/a-propos',
    order: 1,
    contentJson: [
      sec('Parcours & Philosophie', '#ffffff', [
        el('HEADING', {
          text: 'Mon Parcours : 12 Années au Service de l’Excellence',
          color: '#0f172a',
        }),
        el('PARAGRAPH', {
          text: 'Après avoir managé des équipes commerciales de premier plan dans l’UEMOA, j’ai fondé mon cabinet pour transmettre des compétences actionnables.',
        }),
      ]),
    ],
  },
  {
    name: 'Programmes',
    path: '/programmes',
    order: 2,
    contentJson: [
      gridSec('Nos 3 Programmes Signature', '#f8fafc', [
        [
          el('HEADING', { text: '1. Leadership & Négociation', fontSize: '18px' }),
          el('PARAGRAPH', {
            text: 'Pour les dirigeants souhaitant inspirer leurs équipes et closer avec élégance.',
          }),
        ],
        [
          el('HEADING', { text: '2. Duplication Commerciale', fontSize: '18px' }),
          el('PARAGRAPH', {
            text: 'Pour les réseaux MLM et équipes de distribution en quête de scalabilité.',
          }),
        ],
        [
          el('HEADING', { text: '3. Mentorat Individuel VIP', fontSize: '18px' }),
          el('PARAGRAPH', {
            text: 'Accompagnement 1-on-1 sur 6 mois pour un saut quantique de chiffre d’affaires.',
          }),
        ],
      ]),
    ],
  },
  {
    name: 'Contact',
    path: '/contact',
    order: 3,
    contentJson: [
      sec('Prendre Contact', '#ffffff', [
        el('HEADING', { text: 'Réservez Votre Entretien Préalable', color: '#0f172a' }),
        el('FORM', {
          text: 'Formulaire : Nom, Activité, Objectif principal, Email, WhatsApp',
          buttonText: 'Envoyer ma candidature au coaching →',
        }),
      ]),
    ],
  },
];

// 2.3 Entreprise & Services B2B Afrique Francophone (4 pages)
const b2bCorporateWebsitePages: TemplatePageDef[] = [
  {
    name: 'Accueil',
    path: '/',
    order: 0,
    contentJson: [
      sec('Héros Corporate B2B', '#ffffff', [
        el('HEADING', {
          text: 'Solutions Technologiques & Conseil Stratégique pour les Entreprises Africaines',
          color: '#0f172a',
        }),
        el('PARAGRAPH', {
          text: 'Partenaire de confiance des PME et grands comptes dans la digitalisation de leurs processus métiers.',
          color: '#475569',
        }),
        el('BUTTON', {
          text: 'Consulter Nos Solutions B2B →',
          buttonUrl: '/solutions',
          backgroundColor: '#0d9488',
        }),
      ]),
      gridSec('Indicateurs Clés', '#f8fafc', [
        [
          el('HEADING', { text: '+150 Entreprises', color: '#0d9488' }),
          el('PARAGRAPH', { text: 'Accompagnées en Côte d’Ivoire, Sénégal, Mali et Cameroun.' }),
        ],
        [
          el('HEADING', { text: '99.8% Uptime', color: '#0d9488' }),
          el('PARAGRAPH', {
            text: 'Fiabilité et sécurité conforme aux exigences bancaires et télécoms.',
          }),
        ],
        [
          el('HEADING', { text: 'Support 24/7', color: '#0d9488' }),
          el('PARAGRAPH', { text: 'Équipe d’ingénieurs dédiée disponible en continu.' }),
        ],
      ]),
    ],
  },
  {
    name: 'Solutions',
    path: '/solutions',
    order: 1,
    contentJson: [
      sec('Solutions Dédiées', '#ffffff', [
        el('HEADING', { text: 'Notre Gamme de Solutions pour Entreprises', color: '#0f172a' }),
        el('PARAGRAPH', {
          text: 'Infrastructures Cloud, Intégrations API Mobile Money, Plateformes CRM et Systèmes de Facturation.',
        }),
      ]),
    ],
  },
  {
    name: 'Réalisations',
    path: '/realisations',
    order: 2,
    contentJson: [
      sec('Études de Cas & Réalisations', '#f8fafc', [
        el('HEADING', { text: 'Nos Derniers Projets Déployés', color: '#0f172a' }),
        el('PARAGRAPH', {
          text: 'Découvrez comment nous avons optimisé l’encaissement digital d’un groupe de microfinance majeur.',
        }),
      ]),
    ],
  },
  {
    name: 'Contact',
    path: '/contact',
    order: 3,
    contentJson: [
      sec('Contact B2B', '#ffffff', [
        el('HEADING', {
          text: 'Solliciter un Échange avec Notre Direction Commerciale',
          color: '#0f172a',
        }),
        el('FORM', {
          text: 'Formulaire B2B : Nom, Fonction, Société, Téléphone professionnel, Cahier des charges',
          buttonText: 'Transmettre ma demande d’offre B2B →',
        }),
      ]),
    ],
  },
];

// ──────────────────────────────────────────────────────────
// 3. BOUTIQUES EN LIGNE (STORES)
// ──────────────────────────────────────────────────────────

// 3.1 Boutique Moderne Multi-Produits (3 pages)
const modernMultiStorePages: TemplatePageDef[] = [
  {
    name: 'Accueil Boutique',
    path: '/',
    order: 0,
    contentJson: [
      sec('Bannière Promotionnelle & Héros', '#ffffff', [
        el('HEADING', {
          text: 'Boutique Officielle : Produits de Santé, Beauté & Bien-être Premium',
          color: '#0f172a',
        }),
        el('PARAGRAPH', {
          text: 'Livraison express à domicile et paiement à la livraison ou par Mobile Money (Wave, Orange Money).',
          color: '#475569',
        }),
        el('BUTTON', {
          text: 'Explorer le Catalogue des Produits →',
          buttonUrl: '/catalogue',
          backgroundColor: '#0d9488',
        }),
      ]),
      sec('Sélection Coup de Cœur', '#f8fafc', [
        el('HEADING', { text: 'Les Meilleures Ventes du Mois', fontSize: '24px' }),
        el('PRODUCT_CARD', { text: 'Pack Énergie & Détox Complète (Cure 30 Jours)' }),
      ]),
    ],
  },
  {
    name: 'Catalogue Produits',
    path: '/catalogue',
    order: 1,
    contentJson: [
      sec('Grille Catalogue', '#ffffff', [
        el('HEADING', { text: 'Tous Nos Produits Certifiés', color: '#0f172a' }),
        el('PARAGRAPH', {
          text: 'Filtrez par catégorie et bénéficiez de réductions pour les commandes en lot.',
        }),
        el('PRODUCT_CARD', { text: 'Gélules Vitalité Bio - 60 gélules' }),
        el('PRODUCT_CARD', { text: 'Thé Détox Pureté Naturelle' }),
      ]),
    ],
  },
  {
    name: 'Contact & Service Client',
    path: '/contact',
    order: 2,
    contentJson: [
      sec('Assistance Commande', '#ffffff', [
        el('HEADING', { text: 'Une Question sur Votre Commande ou Livraison ?', color: '#0f172a' }),
        el('PARAGRAPH', {
          text: 'Notre service client répond sur WhatsApp du lundi au samedi de 8h à 19h.',
        }),
        el('BUTTON', {
          text: 'Contacter le Service Client sur WhatsApp →',
          buttonUrl: 'https://wa.me/',
          backgroundColor: '#0d9488',
        }),
      ]),
    ],
  },
];

// 3.2 Boutique Produits Numériques & Formations (2 pages)
const digitalProductsStorePages: TemplatePageDef[] = [
  {
    name: 'Boutique Produits Numériques',
    path: '/',
    order: 0,
    contentJson: [
      sec('Héros Boutique Numérique', '#ffffff', [
        el('HEADING', {
          text: 'Ebooks, Modèles Prêts à l’Emploi & Formations Accélérées',
          color: '#0f172a',
        }),
        el('PARAGRAPH', {
          text: 'Téléchargement instantané dès validation du paiement. Accès à vie et mises à jour gratuites.',
          color: '#475569',
        }),
      ]),
      gridSec('Produits Numériques Populaires', '#f8fafc', [
        [
          el('PRODUCT_CARD', { text: 'Ebook : Le Guide du Recrutement MLM Moderne' }),
          el('BUTTON', {
            text: 'Acheter pour 15 000 XOF',
            buttonUrl: '/checkout',
            backgroundColor: '#0d9488',
          }),
        ],
        [
          el('PRODUCT_CARD', { text: 'Pack de 50 Templates WhatsApp & Scripts de Vente' }),
          el('BUTTON', {
            text: 'Acheter pour 25 000 XOF',
            buttonUrl: '/checkout',
            backgroundColor: '#0d9488',
          }),
        ],
      ]),
    ],
  },
  {
    name: 'FAQ & Support Téléchargements',
    path: '/faq',
    order: 1,
    contentJson: [
      sec('FAQ Numérique', '#ffffff', [
        el('HEADING', { text: 'Questions Fréquentes sur Vos Achats Numériques', color: '#0f172a' }),
        el('PARAGRAPH', {
          text: 'Comment télécharger ? Quelles sont les garanties ? Retrouvez toutes les réponses ici.',
        }),
      ]),
    ],
  },
];

// ──────────────────────────────────────────────────────────
// 4. BLOG PROFESSIONNEL (BLOG)
// ──────────────────────────────────────────────────────────

const growthBusinessBlogPosts: TemplatePostDef[] = [
  {
    title: 'Les 5 leviers pour scaler votre réseau MLM en Afrique en 2026',
    slug: '5-leviers-scaler-reseau-mlm-afrique-2026',
    categories: ['Marketing de Réseau', 'Croissance'],
    authorName: 'Amadou Koné',
    wordCount: 420,
    status: 'PUBLISHED',
    contentHtml: `
      <h2>Introduction : L'ère du bouche-à-oreille digital</h2>
      <p>Pendant des décennies, le marketing de réseau en Afrique s'est heurté aux limites du cercle proche et des réunions d'hôtels coûteuses. Aujourd'hui, l'omniprésence du smartphone et la pénétration de WhatsApp transforment radicalement les règles du jeu.</p>

      <h3>1. Remplacer la liste de noms par des tunnels de capture</h3>
      <p>Plutôt que d'épuiser vos amis et votre famille, configurez une page de capture simple offrant une ressource gratuite (guide, vidéo, invitation à un atelier). Vous attirez ainsi uniquement des prospects activement intéressés par l'indépendance financière.</p>

      <h3>2. Tirer parti de la puissance de WhatsApp Business</h3>
      <p>En Afrique subsaharienne, le taux d'ouverture des emails dépasse rarement 18%, tandis que WhatsApp atteint des sommets supérieurs à 90%. Automatiser la première prise de contact et le partage des présentations via WhatsApp garantit un engagement maximal.</p>

      <h3>3. Intégrer les paiements Mobile Money (Wave, Orange Money)</h3>
      <p>Ne perdez plus 70% de vos nouveaux inscrits à l'étape du règlement. L'intégration directe des passerelles locales supprime la friction et permet une adhésion immédiate en quelques secondes.</p>

      <h3>4. Systématiser la duplication dès les premières 48 heures</h3>
      <p>Un nouveau filleul qui n'obtient aucun résultat ou qui n'a pas de roadmap claire dans ses 48 premières heures risque d'abandonner. Offrez-lui un tunnel répliqué à son nom dès son entrée.</p>

      <h3>Conclusion</h3>
      <p>Le succès en MLM ne repose plus sur la chance ou l'insistance, mais sur la mise en place d'un système fluide et duplicable.</p>
    `.trim(),
  },
  {
    title: 'Comment closer des offres d’accompagnement High-Ticket avec assurance',
    slug: 'closer-offres-accompagnement-high-ticket',
    categories: ['Vente & Négociation', 'Conseil'],
    authorName: 'Amadou Koné',
    wordCount: 380,
    status: 'PUBLISHED',
    contentHtml: `
      <h2>L'art de la vente consultative sans forcer</h2>
      <p>Vendre un programme de coaching ou une prestation de conseil à plus d'un million de XOF n'a rien à voir avec la vente de produits grand public. Il s'agit avant tout d'établir un diagnostic rigoureux de la situation de votre prospect.</p>

      <h3>La structure de l'appel en 5 étapes</h3>
      <ul>
        <li><strong>Étape 1 : Le cadrage (3 minutes)</strong> — Poser l'objectif de la session et confirmer la disponibilité du prospect.</li>
        <li><strong>Étape 2 : Le diagnostic de l'état actuel (15 minutes)</strong> — Comprendre où bloque la croissance et chiffrer le coût de l'inaction.</li>
        <li><strong>Étape 3 : La vision souhaitée (10 minutes)</strong> — Définir clairement les objectifs atteignables à 6 ou 12 mois.</li>
        <li><strong>Étape 4 : L'écart (The Gap)</strong> — Démontrer pourquoi les solutions testées jusqu'ici n'ont pas fonctionné.</li>
        <li><strong>Étape 5 : L'invitation à collaborer</strong> — Présenter votre offre comme le pont logique entre l'état actuel et la vision.</li>
      </ul>

      <p>Lorsque le diagnostic est bien posé, le prix cesse d'être une dépense pour devenir un investissement mesurable.</p>
    `.trim(),
  },
  {
    title: 'Automatiser son marketing relationnel avec l’IA et WhatsApp',
    slug: 'automatiser-marketing-relationnel-ia-whatsapp',
    categories: ['Automatisation & IA', 'Stratégie'],
    authorName: 'Équipe Syncrolum',
    wordCount: 350,
    status: 'PUBLISHED',
    contentHtml: `
      <h2>Pourquoi le marketing conversationnel domine en 2026</h2>
      <p>Les consommateurs et partenaires commerciaux n'attendent plus des jours pour recevoir un devis ou une réponse. Ils veulent un dialogue instantané, personnalisé et réactif.</p>

      <h3>L'intelligence artificielle au service de la qualification</h3>
      <p>L'utilisation de chatbots IA entraînés sur votre catalogue permet de qualifier automatiquement le budget et le besoin d'un prospect avant même qu'un commercial ne prenne la main. Cela fait gagner jusqu'à 15 heures de travail par semaine à vos équipes.</p>

      <p>Avec Syncrolum, chaque conversation WhatsApp, formulaire et prise de rendez-vous est centralisé dans un tableau de bord unique pour un suivi sans faille.</p>
    `.trim(),
  },
];

// ──────────────────────────────────────────────────────────
// CATALOGUE COMPLET EXPORTÉ
// ──────────────────────────────────────────────────────────

export const SITES_TEMPLATES_CATALOG: SiteTemplateItem[] = [
  // A. TUNNELS
  {
    id: 'funnel-mlm-duplication',
    name: 'Tunnel Recrutement & Duplication MLM',
    kind: 'TUNNEL',
    category: 'Marketing de Réseau & MLM',
    description:
      'Système complet de capture de filleuls, présentation vidéo de l’opportunité et onboarding automatisé.',
    badges: ['3 étapes', 'Formulaire WhatsApp', 'Vidéo VSL'],
    pages: mlmDuplicationPages,
  },
  {
    id: 'funnel-high-ticket-coaching',
    name: 'Tunnel Coaching & Consultation Haute Valeur',
    kind: 'TUNNEL',
    category: 'Coaching & Consulting',
    description:
      'Tunnel avec étude de cas vidéo, formulaire de qualification approfondi et prise de rendez-vous stratégique.',
    badges: ['3 étapes', 'Réservation de créneaux', 'Haute Conversion'],
    pages: coachingHighTicketPages,
  },
  {
    id: 'funnel-product-sales',
    name: 'Tunnel Vente Produit & Formation',
    kind: 'TUNNEL',
    category: 'Infoproduits & E-commerce',
    description:
      'Page de vente longue détaillée, bon de commande connecté aux passerelles Paiements et confirmation.',
    badges: ['3 étapes', 'Checkout Mobile Money & CB', 'Garantie 30J'],
    pages: productSalesPages,
  },
  {
    id: 'funnel-live-webinar',
    name: 'Tunnel Webinaire & Masterclass en Direct',
    kind: 'TUNNEL',
    category: 'Événements & Webinaire',
    description:
      'Page d’inscription avec compte à rebours dynamique, programme détaillé et confirmation avec rappel WhatsApp.',
    badges: ['2 étapes', 'Compte à rebours', 'Rappels WhatsApp'],
    pages: webinarFunnelPages,
  },

  // B. SITES WEB
  {
    id: 'website-digital-agency',
    name: 'Site Agence Digitale & Marketing',
    kind: 'WEBSITE',
    category: 'Agences & Prestataires',
    description:
      'Site vitrine moderne 4 pages avec grille de services, 3 offres tarifaires et formulaire de devis connecté au CRM.',
    badges: ['4 pages', 'Grille Tarifaire', 'Formulaire Devis'],
    pages: agencyWebsitePages,
  },
  {
    id: 'website-coach-consultant',
    name: 'Site Coach, Consultant & Formateur',
    kind: 'WEBSITE',
    category: 'Coaching & Consulting',
    description:
      'Site professionnel mettant en valeur votre méthode, votre parcours, vos programmes et vos témoignages clients.',
    badges: ['4 pages', 'Bio & Témoignages', 'Programmes'],
    pages: coachWebsitePages,
  },
  {
    id: 'website-b2b-corporate',
    name: 'Site Entreprise & Services B2B',
    kind: 'WEBSITE',
    category: 'Corporate & Entreprises',
    description:
      'Design corporate épuré vert/teal & blanc avec chiffres clés, réalisations et formulaire B2B.',
    badges: ['4 pages', 'Chiffres clés', 'Études de cas'],
    pages: b2bCorporateWebsitePages,
  },

  // C. BOUTIQUES EN LIGNE
  {
    id: 'store-modern-multi',
    name: 'Boutique Moderne Multi-Produits',
    kind: 'STORE',
    category: 'E-commerce & Retail',
    description:
      'Boutique e-commerce avec bannière promotionnelle, catalogue produits connectés aux Paiements et réassurance livraison.',
    badges: ['3 pages', 'Catalogue Dynamique', 'Wave & Orange'],
    pages: modernMultiStorePages,
  },
  {
    id: 'store-digital-products',
    name: 'Boutique Produits Numériques & Formations',
    kind: 'STORE',
    category: 'Produits Digitaux',
    description:
      'Optimisée pour la vente d’ebooks, templates et masterclasses avec téléchargement immédiat et support FAQ.',
    badges: ['2 pages', 'Livraison Immédiate', 'FAQ Support'],
    pages: digitalProductsStorePages,
  },

  // D. BLOGS
  {
    id: 'blog-growth-business',
    name: 'Blog Croissance & Business',
    kind: 'BLOG',
    category: 'Médias & Contenus',
    description:
      'Blog professionnel prêt à l’emploi avec 3 articles complets pré-rédigés en français sur le MLM, le closing et l’IA.',
    badges: ['1 BlogSite', '3 Articles Rédigés', 'Catégories'],
    posts: growthBusinessBlogPosts,
  },
];
