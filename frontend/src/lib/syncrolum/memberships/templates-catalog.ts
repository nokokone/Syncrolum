/**
 * Syncrolum Memberships & Formations 2.0 - Catalogue Officiel de Vrais Templates Pédagogiques
 * Conforme à la charte Syncrolum (Vert/Teal & Blanc) et 100 % en français.
 * 4 Cours Complets (MLM, Closing, VIP Membership, Personal Branding) + 3 Modèles de Certificats & Badges.
 */

export interface LessonTemplateDef {
  title: string;
  slug: string;
  order: number;
  contentType: 'VIDEO' | 'AUDIO' | 'ARTICLE' | 'ASSESSMENT';
  videoUrl?: string;
  audioUrl?: string;
  thumbnailUrl?: string;
  bodyHtml: string;
  assessmentJson?: Record<string, any>;
  published?: boolean;
}

export interface CategoryTemplateDef {
  title: string;
  description: string;
  order: number;
  lessons: LessonTemplateDef[];
}

export interface CourseTemplateItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  badge: string;
  themeLayout: 'CLASSIC' | 'NEW_YORK' | 'NEUE' | 'NEO_CLASSIC';
  instructorName: string;
  instructorBio: string;
  categories: CategoryTemplateDef[];
  defaultOffer: {
    title: string;
    pricingType: 'FREE' | 'ONE_TIME' | 'RECURRING';
    price: number;
    currency: string;
    description: string;
  };
  linkedCertificate: {
    title: string;
    description: string;
    type: 'CERTIFICATE' | 'BADGE';
    canvasJson: Record<string, any>;
  };
}

export interface CertificateTemplateItem {
  id: string;
  title: string;
  type: 'CERTIFICATE' | 'BADGE';
  description: string;
  canvasJson: Record<string, any>;
}

// ──────────────────────────────────────────────────────────
// 1. TEMPLATE : Blueprint Duplication MLM 48h
// ──────────────────────────────────────────────────────────
const mlmDuplicationTemplate: CourseTemplateItem = {
  id: 'mlm-duplication',
  title: 'Blueprint Duplication MLM 48h',
  slug: 'blueprint-duplication-mlm-48h',
  category: 'Marketing Relationnel & MLM',
  description:
    'Système complet de démarrage express : liste de contacts qualifiés, scripts WhatsApp prêts à l’emploi et méthode de parrainage duplicable.',
  badge: 'Recommandé',
  themeLayout: 'CLASSIC',
  instructorName: 'Directeur Réseau & Académie Syncrolum',
  instructorBio:
    'Leader Top Earner et formateur en marketing de réseau ayant accompagné plus de 3 000 distributeurs vers l’indépendance financière.',
  defaultOffer: {
    title: 'Accès Intégral Blueprint MLM 48h',
    pricingType: 'FREE',
    price: 0,
    currency: 'XOF',
    description:
      'Offert à tous les nouveaux distributeurs de votre réseau pour accélérer leur premier parrainage.',
  },
  linkedCertificate: {
    title: 'Certificat de Démarrage & Duplication MLM 48h',
    type: 'CERTIFICATE',
    description: 'Atteste de la validation des compétences de prospection et de duplication.',
    canvasJson: {
      title: 'CERTIFICAT DE DUPLICATION & LEADERSHIP',
      subtitle: 'Décerné avec toutes les félicitations du réseau à',
      recipientPlaceholder: '{{contact.name}}',
      reason:
        'Pour avoir complété avec succès les protocoles de démarrage rapide et parrainage éthique du programme',
      coursePlaceholder: '{{membership.productTitle}}',
      instructorPlaceholder: '{{membership.instructorName}}',
      dateText: 'Délivré le {{date.issued}}',
      primaryColor: '#0d9488',
      borderColor: '#0f766e',
    },
  },
  categories: [
    {
      title: 'Module 1 — Fondations & Démarrage Rapide',
      description:
        'Posez les bases solides de votre entreprise relationnelle dès les premières 48 heures.',
      order: 1,
      lessons: [
        {
          title: 'Bienvenue & Vision 48h',
          slug: 'bienvenue-et-vision-48h',
          order: 1,
          contentType: 'VIDEO',
          videoUrl: 'https://assets.syncrolum.com/videos/mlm-intro-48h.mp4',
          bodyHtml: `
            <h3>Bienvenue dans votre aventure de Marketing Relationnel 👋</h3>
            <p>Les 48 premières heures de votre activité déterminent 80 % de votre trajectoire de succès. Ce module a été pensé pour vous épargner les erreurs courantes des débutants et vous donner un cap clair et immédiatement actionnable.</p>
            <h4>Vos 3 engagements personnels pour réussir :</h4>
            <ul>
              <li><strong>La constance quotidienne :</strong> 30 minutes de prospection ciblée valent mieux que 5 heures le week-end.</li>
              <li><strong>La posture de l'offre :</strong> Vous n'avez rien à quémander ; vous apportez une opportunité concrète et des solutions.</li>
              <li><strong>L'éthique et la transparence :</strong> Aucun faux espoir, aucun mensonge sur les gains. Les résultats viennent du travail structuré.</li>
            </ul>
            <h4>Feuille de route des prochaines 48 heures :</h4>
            <ol>
              <li>Visionner les leçons de ce module et télécharger la fiche d'évaluation des contacts.</li>
              <li>Établir votre première liste de 50 contacts en suivant la méthode des 3 cercles.</li>
              <li>Planifier votre appel à 3 voies avec votre parrain pour vos 5 premiers échanges.</li>
            </ol>
          `,
        },
        {
          title: 'Construire sa liste de 50 contacts qualifiés',
          slug: 'construire-sa-liste-de-50-contacts',
          order: 2,
          contentType: 'ARTICLE',
          bodyHtml: `
            <h3>La méthode des 3 cercles concentriques</h3>
            <p>Votre liste de contacts est le carburant de votre entreprise. Ne préjugez de personne, mais classez méthodiquement vos relations :</p>
            <h4>1. Le Cercle Chaud (10 personnes) :</h4>
            <p>Amis proches, famille bienveillante, collègues de confiance. Ils vous écouteront par affection ou respect mutuel. Objectif : s'entraîner et solliciter des retours bienveillants ou du parrainage produit.</p>
            <h4>2. Le Cercle Tiède (25 personnes) :</h4>
            <p>Anciens camarades, connaissances des réseaux sociaux, commerçants de votre quartier, contacts de vos activités associatives. Ce sont souvent les meilleurs profils pour le développement d'affaires.</p>
            <h4>3. Le Cercle Froid (15 personnes) :</h4>
            <p>Membres de groupes Facebook ciblés, relations LinkedIn, contacts issus d'annonces ou d'événements. Ce cercle s'agrandira continuellement grâce aux outils Syncrolum.</p>
            <div style="background-color: #f0fdfa; border-left: 4px solid #0d9488; padding: 12px; margin: 16px 0; border-radius: 4px;">
              <strong>Conseil Pro :</strong> Ne pitchez jamais un contact à froid sans avoir d'abord découvert son besoin (temps, revenus complémentaires, liberté géographique).
            </div>
          `,
        },
        {
          title: 'Préparer son profil et son pitch en 30 secondes',
          slug: 'preparer-profil-et-pitch',
          order: 3,
          contentType: 'ARTICLE',
          bodyHtml: `
            <h3>Votre vitrine sur WhatsApp & les réseaux sociaux</h3>
            <p>Avant d'envoyer votre premier message, assurez-vous que votre profil inspire la confiance et le professionnalisme :</p>
            <ul>
              <li><strong>Photo de profil :</strong> Souriante, nette, bien cadrée (évitez les logos d'entreprise ou les photos floues).</li>
              <li><strong>Statut WhatsApp :</strong> Une phrase inspirante orientée vers l'aide aux autres plutôt que "Contactez-moi pour devenir riche".</li>
              <li><strong>Votre Elevator Pitch (30 secondes) :</strong></li>
            </ul>
            <blockquote style="background: #f8fafc; border-left: 3px solid #cbd5e1; padding: 10px 14px; font-style: italic; margin: 12px 0;">
              « J'accompagne des professionnels et des entrepreneurs indépendants à développer une source de revenus récurrente en ligne grâce à un modèle éprouvé et des outils d'automatisation modernes. Et toi, où en es-tu de tes projets cette année ? »
            </blockquote>
          `,
        },
      ],
    },
    {
      title: 'Module 2 — Prospection & Premier Parrainage',
      description:
        'Passez à l’action avec les scripts éprouvés et validez votre première affiliation.',
      order: 2,
      lessons: [
        {
          title: 'Scripts WhatsApp & Réseaux sociaux prêts à copier',
          slug: 'scripts-whatsapp-prospection',
          order: 1,
          contentType: 'ARTICLE',
          bodyHtml: `
            <h3>5 Scripts mot-à-mot à haute conversion</h3>
            <h4>Script 1 — Reconnexion avec le Cercle Chaud / Tiède :</h4>
            <pre style="background: #f1f5f9; padding: 12px; border-radius: 6px; font-size: 13px; color: #1e293b;">
Salut [Prénom], j'espère que tu vas bien !
Je pensais à toi récemment parce que je développe actuellement un nouveau projet d'affaires en parallèle dans [le digital / la santé / le bien-être].
Comme je sais que tu as l'esprit d'initiative, j'aimerais beaucoup avoir ton avis sur notre concept. Tu aurais 10 minutes ce jeudi pour un coup de fil rapide ?</pre>

            <h4>Script 2 — Réponse à « C'est quoi exactement ? » :</h4>
            <pre style="background: #f1f5f9; padding: 12px; border-radius: 6px; font-size: 13px; color: #1e293b;">
C'est justement pour te montrer un aperçu concret que je te propose qu'on s'appelle 10 min.
Si ce n'est pas pour toi, aucun souci du tout, mais si ça te parle, tu vas adorer l'approche. Tu es plutôt dispo en fin d'après-midi ou en soirée ?</pre>
          `,
        },
        {
          title: 'Conclure son premier parrainage & Dupliquer',
          slug: 'conclure-premier-parrainage',
          order: 2,
          contentType: 'ASSESSMENT',
          bodyHtml: `
            <h3>L'Appel à 3 Voies : Le secret de la duplication</h3>
            <p>Lors de vos 5 premiers rendez-vous d'opportunité, faites TOUJOURS intervenir votre parrain ou marraine. Vous édifiez votre parrain, il présente la vision et répond aux objections, et vous apprenez en temps réel.</p>
            <h4>Validation des acquis du module :</h4>
            <p>Répondez au quiz ci-dessous pour valider votre certificat de fin de formation et débloquer vos badges d'excellence.</p>
          `,
          assessmentJson: {
            title: 'Évaluation des Fondations MLM 48h',
            passScore: 80,
            questions: [
              {
                id: 'q1',
                question:
                  'Quel est l’objectif principal des 48 premières heures en marketing de réseau ?',
                options: [
                  'Devenir millionnaire immédiatement',
                  'Établir sa liste de 50 contacts et planifier ses premiers appels avec son parrain',
                  'Acheter tout le stock de l’entreprise',
                  'Spammer tous ses contacts sur Facebook',
                ],
                correctIndex: 1,
              },
              {
                id: 'q2',
                question:
                  'Comment devez-vous réagir si un contact vous demande « C’est quoi exactement ? » par message ?',
                options: [
                  'Lui envoyer un roman de 50 lignes détaillant toute la société',
                  'Lui proposer un échange vocal rapide de 10 minutes pour lui expliquer clairement',
                  'Lui dire que c’est un secret',
                  'L’ignorer',
                ],
                correctIndex: 1,
              },
              {
                id: 'q3',
                question: 'Qu’est-ce qu’un appel à 3 voies ?',
                options: [
                  'Un appel entre 3 prospects inconnus',
                  'Un échange où votre parrain expérimenté présente l’opportunité pendant que vous observez',
                  'Un bug de ligne téléphonique',
                  'Une visioconférence obligatoire de 3 heures',
                ],
                correctIndex: 1,
              },
            ],
          },
        },
      ],
    },
  ],
};

// ──────────────────────────────────────────────────────────
// 2. TEMPLATE : Bootcamp Ventes & Closing Haute Conversion
// ──────────────────────────────────────────────────────────
const salesMasteryTemplate: CourseTemplateItem = {
  id: 'sales-mastery',
  title: 'Bootcamp Ventes & Closing Haute Conversion',
  slug: 'bootcamp-ventes-closing-haute-conversion',
  category: 'Ventes & Négociation',
  description:
    'Méthodologie commerciale complète : psychologie d’achat, qualification rigoureuse, traitement des objections et closing assertif avec suivi CRM.',
  badge: 'Populaire',
  themeLayout: 'NEW_YORK',
  instructorName: 'Directeur Commercial & Closing Syncrolum',
  instructorBio:
    'Expert en négociation B2B et B2C, plus de 12 millions de FCFA de contrats signés et formateur certifié.',
  defaultOffer: {
    title: 'Accès Bootcamp Ventes & Closing',
    pricingType: 'ONE_TIME',
    price: 35000,
    currency: 'XOF',
    description:
      'Formation complète 12 leçons avec modèles d’offres, fiches de qualification et scripts de closing.',
  },
  linkedCertificate: {
    title: 'Certificat Professionnel de Closer Commercial',
    type: 'CERTIFICATE',
    description:
      'Certification validant les techniques de vente consultative et de closing haute valeur.',
    canvasJson: {
      title: 'CERTIFICATION PROFESSIONNELLE EN VENTE & CLOSING',
      subtitle: 'Attribuée avec mention spéciale d’excellence à',
      recipientPlaceholder: '{{contact.name}}',
      reason:
        'Pour sa maîtrise des techniques de découverte des besoins, de négociation et de closing éthique dans le programme',
      coursePlaceholder: '{{membership.productTitle}}',
      instructorPlaceholder: '{{membership.instructorName}}',
      dateText: 'Délivré le {{date.issued}}',
      primaryColor: '#0f766e',
      borderColor: '#0d9488',
    },
  },
  categories: [
    {
      title: 'Module 1 — Psychologie d’achat & Mindset du Closer',
      description: 'Comprenez ce qui pousse un être humain à prendre une décision d’achat.',
      order: 1,
      lessons: [
        {
          title: 'Déclencheurs émotionnels vs rationnels',
          slug: 'declencheurs-emotionnels-vs-rationnels',
          order: 1,
          contentType: 'VIDEO',
          videoUrl: 'https://assets.syncrolum.com/videos/sales-psychology.mp4',
          bodyHtml:
            '<p>On achète par émotion et on justifie par la logique. Découvrez comment identifier la douleur cachée qui motive réellement votre prospect.</p>',
        },
        {
          title: 'Le coût de l’inaction',
          slug: 'le-cout-de-l-inaction',
          order: 2,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>Aider le prospect à quantifier précisément ce que lui coûte son problème non résolu en temps, en stress et en argent.</p>',
        },
        {
          title: 'Cartographie des croyances limitantes',
          slug: 'croyances-limitantes-du-closer',
          order: 3,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>Éliminez le syndrome de l’imposteur et la peur de demander le paiement. Vendre est un acte de service et d’aide.</p>',
        },
      ],
    },
    {
      title: 'Module 2 — Qualification & Découverte Approfondie',
      description:
        'Posez les bonnes questions pour filtrer les prospects et positionner la solution parfaite.',
      order: 2,
      lessons: [
        {
          title: 'La méthode SPIN Selling adaptée au digital',
          slug: 'methode-spin-selling-digital',
          order: 1,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>Situation, Problème, Implication, Need-Payoff : la structure infaillible pour mener une consultation sans forcer.</p>',
        },
        {
          title: 'Questions ouvertes à fort impact émotionnel',
          slug: 'questions-ouvertes-impact',
          order: 2,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>Comment amener le prospect à verbaliser lui-même pourquoi votre solution est exactement ce dont il a besoin.</p>',
        },
        {
          title: 'Détecter le vrai décideur et le budget disponible',
          slug: 'detecter-decideur-budget',
          order: 3,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>Les questions clés pour s’assurer que vous n’êtes pas en train de présenter à une personne qui n’a pas le pouvoir de payer.</p>',
        },
      ],
    },
    {
      title: 'Module 3 — Présentation de l’Offre & Objections',
      description: 'Créez une offre irrésistible et répondez aux freins d’achat avec sérénité.',
      order: 3,
      lessons: [
        {
          title: 'L’empilement de valeur (Value Stack)',
          slug: 'empilement-de-valeur',
          order: 1,
          contentType: 'VIDEO',
          videoUrl: 'https://assets.syncrolum.com/videos/sales-valuestack.mp4',
          bodyHtml:
            '<p>Faites passer la perception de valeur de votre produit à 10 fois son prix réel avec des bonus et garanties stratégiques.</p>',
        },
        {
          title: 'Démystifier les 5 objections universelles',
          slug: 'les-5-objections-universelles',
          order: 2,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>« C’est trop cher », « Je n’ai pas le temps », « Je dois en parler à mon conjoint », « Je vais réfléchir », « Est-ce que ça marche pour moi ? » : les réponses rédigées au mot près.</p>',
        },
        {
          title: 'Technique du recadrage en douceur',
          slug: 'technique-du-recadrage',
          order: 3,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>Comment transformer un doute en opportunité de dialogue sans jamais paraître agressif ni sur la défensive.</p>',
        },
      ],
    },
    {
      title: 'Module 4 — Closing & Automatisation CRM',
      description: 'Finalisez l’encaissement et suivez vos relances dans Syncrolum.',
      order: 4,
      lessons: [
        {
          title: 'Les 4 questions de closing direct',
          slug: 'les-4-questions-de-closing',
          order: 1,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>La transition fluide entre la présentation et l’envoi du lien de paiement Wave/Orange Money/Stripe.</p>',
        },
        {
          title: 'Suivi multicanal WhatsApp & Email à J+1 et J+3',
          slug: 'suivi-multicanal-relances',
          order: 2,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>La séquence de relance bienveillante qui récupère 35 % des indécis sans passer pour un démarcheur lourd.</p>',
        },
        {
          title: 'Automatiser ses pipelines commerciaux dans Syncrolum',
          slug: 'automatiser-pipelines-crm',
          order: 3,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>Connectez vos formulaires, vos liens de paiement et vos rappels SMS dans le module Opportunités & Paiements.</p>',
        },
      ],
    },
  ],
};

// ──────────────────────────────────────────────────────────
// 3. TEMPLATE : Académie Membership & Coaching VIP
// ──────────────────────────────────────────────────────────
const vipCoachingTemplate: CourseTemplateItem = {
  id: 'vip-coaching',
  title: 'Académie Membership & Coaching VIP',
  slug: 'academie-membership-coaching-vip',
  category: 'Abonnement & Communauté',
  description:
    'Modèle clé en main pour espace membre récurrent : onboarding VIP, masterclasses stratégiques et sessions questions-réponses.',
  badge: 'Prêt à l’emploi',
  themeLayout: 'NEUE',
  instructorName: 'Directrice Programmes & Mentorat Syncrolum',
  instructorBio: 'Spécialiste de la fidélisation des abonnés et animatrice de communautés d’élite.',
  defaultOffer: {
    title: 'Abonnement Mensuel Club VIP',
    pricingType: 'RECURRING',
    price: 15000,
    currency: 'XOF',
    description:
      'Accès illimité aux masterclasses mensuelles, au forum privé et aux enregistrements exclusifs.',
  },
  linkedCertificate: {
    title: 'Badge d’Honneur Membre VIP',
    type: 'BADGE',
    description: 'Distinction accordée aux membres actifs engagés dans la communauté VIP.',
    canvasJson: {
      title: 'MEMBRE OFFICIEL DU CERCLE VIP',
      subtitle: 'Délivré pour engagement continu au sein de l’Académie',
      recipientPlaceholder: '{{contact.name}}',
      reason:
        'Participation active aux ateliers mensuels et contribution à l’intelligence collective',
      coursePlaceholder: '{{membership.productTitle}}',
      instructorPlaceholder: '{{membership.instructorName}}',
      dateText: 'Délivré le {{date.issued}}',
      primaryColor: '#059669',
      borderColor: '#047857',
    },
  },
  categories: [
    {
      title: 'Module 1 — Orientation & Onboarding VIP',
      description: 'Découvrez les règles du cercle privé et planifiez vos priorités.',
      order: 1,
      lessons: [
        {
          title: 'Bienvenue dans le cercle privé & Charte d’engagement',
          slug: 'bienvenue-charte-vip',
          order: 1,
          contentType: 'VIDEO',
          videoUrl: 'https://assets.syncrolum.com/videos/vip-welcome.mp4',
          bodyHtml:
            '<p>Toutes nos félicitations pour votre adhésion. Prenez connaissance des règles d’entraide et de confidentialité de notre groupe.</p>',
        },
        {
          title: 'Définition de votre feuille de route personnalisée',
          slug: 'feuille-de-route-personnalisee',
          order: 2,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>Téléchargez votre carnet de bord trimestriel pour fixer vos 3 indicateurs de progression clés.</p>',
        },
      ],
    },
    {
      title: 'Module 2 — Masterclasses Mensuelles & Sessions Live',
      description: 'Accédez aux enregistrements des ateliers d’experts et aux résumés exécutifs.',
      order: 2,
      lessons: [
        {
          title: 'Masterclass : Stratégies de Croissance & Scaling',
          slug: 'masterclass-croissance-scaling',
          order: 1,
          contentType: 'VIDEO',
          videoUrl: 'https://assets.syncrolum.com/videos/masterclass-scaling.mp4',
          bodyHtml:
            '<p>Comment structurer son activité pour passer de 500 000 FCFA à 3 000 000 FCFA de chiffre d’affaires mensuel récurrent.</p>',
        },
        {
          title: 'Questions-Réponses Privées & Retours d’expérience',
          slug: 'questions-reponses-privées',
          order: 2,
          contentType: 'AUDIO',
          audioUrl: 'https://assets.syncrolum.com/audio/qa-session.mp3',
          bodyHtml:
            '<p>Écoutez l’enregistrement de notre dernière session de coaching de groupe avec les études de cas des membres.</p>',
        },
      ],
    },
  ],
};

// ──────────────────────────────────────────────────────────
// 4. TEMPLATE : Personal Branding & Création de Contenu
// ──────────────────────────────────────────────────────────
const digitalCreatorTemplate: CourseTemplateItem = {
  id: 'digital-creator',
  title: 'Personal Branding & Création de Contenu',
  slug: 'personal-branding-creation-de-contenu',
  category: 'Marketing Digital & Réseaux',
  description:
    'Système d’attraction organique de prospects : positionnement d’autorité, création de vidéos courtes à fort impact et conversion WhatsApp.',
  badge: 'Nouveau',
  themeLayout: 'NEO_CLASSIC',
  instructorName: 'Responsable Médias & Création de Contenu',
  instructorBio:
    'Créateur de contenu aux millions de vues sur TikTok et YouTube, formateur en vidéo smartphone et storytelling.',
  defaultOffer: {
    title: 'Programme Personal Branding Immersion',
    pricingType: 'ONE_TIME',
    price: 25000,
    currency: 'XOF',
    description:
      'Accès à toutes les leçons vidéo, templates de scripts viraux et fiches techniques de tournage.',
  },
  linkedCertificate: {
    title: 'Certificat d’Expert en Création de Contenu & Influence',
    type: 'CERTIFICATE',
    description:
      'Reconnaissance de l’aptitude à produire du contenu d’autorité et générer des leads qualifiés.',
    canvasJson: {
      title: 'CERTIFICATION EXPERT PERSONAL BRANDING',
      subtitle: 'Décernée avec reconnaissance de créativité à',
      recipientPlaceholder: '{{contact.name}}',
      reason:
        'Pour avoir développé avec succès une stratégie d’attraction et d’influence digitale dans le programme',
      coursePlaceholder: '{{membership.productTitle}}',
      instructorPlaceholder: '{{membership.instructorName}}',
      dateText: 'Délivré le {{date.issued}}',
      primaryColor: '#0d9488',
      borderColor: '#115e59',
    },
  },
  categories: [
    {
      title: 'Module 1 — Positionnement d’Autorité & Niche',
      description: 'Faites-vous repérer instantanément par votre audience idéale.',
      order: 1,
      lessons: [
        {
          title: 'Définir sa proposition de valeur unique',
          slug: 'proposition-de-valeur-unique',
          order: 1,
          contentType: 'VIDEO',
          videoUrl: 'https://assets.syncrolum.com/videos/branding-positioning.mp4',
          bodyHtml:
            '<p>Pourquoi vouloir parler à tout le monde vous rend invisible. Trouvez votre angle différenciant en 3 questions.</p>',
        },
        {
          title: 'Identifier son avatar client idéal',
          slug: 'identifier-avatar-client',
          order: 2,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>Construisez le profil détaillé de la personne prête à investir dans vos solutions sans hésiter.</p>',
        },
      ],
    },
    {
      title: 'Module 2 — Vidéos Courtes Virales (TikTok, Reels, Shorts)',
      description: 'Maîtrisez la vidéo smartphone qui capte l’attention en 3 secondes.',
      order: 2,
      lessons: [
        {
          title: 'La formule des 3 premières secondes (Hook)',
          slug: 'formule-hook-3-secondes',
          order: 1,
          contentType: 'VIDEO',
          videoUrl: 'https://assets.syncrolum.com/videos/hooks-examples.mp4',
          bodyHtml:
            '<p>20 exemples de phrases d’accroche qui arrêtent le scroll et obligent l’internaute à regarder votre vidéo.</p>',
        },
        {
          title: 'Tournage et montage fluide au smartphone',
          slug: 'tournage-montage-smartphone',
          order: 2,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>Éclairage, son, cadrage et sous-titrage dynamique avec CapCut sans avoir besoin de matériel coûteux.</p>',
        },
        {
          title: 'Comprendre les algorithmes et la rétention d’audience',
          slug: 'algorithmes-retention-video',
          order: 3,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>Les métriques qui comptent vraiment : temps de visionnage moyen, partages et sauvegardes.</p>',
        },
      ],
    },
    {
      title: 'Module 3 — Monétisation & Conversion vers WhatsApp/CRM',
      description: 'Transformez vos vues en rendez-vous qualifiés et en ventes réelles.',
      order: 3,
      lessons: [
        {
          title: 'Transformer des spectateurs en contacts qualifiés sur WhatsApp',
          slug: 'transformer-vues-en-contacts-whatsapp',
          order: 1,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>Comment intégrer un appel à l’action élégant à la fin de chaque contenu vers votre lien WhatsApp Syncrolum.</p>',
        },
        {
          title: 'Créer un Lead Magnet irrésistible en 1 heure',
          slug: 'lead-magnet-irresistible',
          order: 2,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>Guide PDF, checklist, mini-formation vidéo : offrez une victoire rapide pour obtenir les coordonnées de vos prospects.</p>',
        },
        {
          title: 'Le système d’automatisation complet avec Syncrolum',
          slug: 'systeme-automatisation-syncrolum',
          order: 3,
          contentType: 'ARTICLE',
          bodyHtml:
            '<p>Connectez vos formulaires, campagnes d’emails et tunnels pour générer des leads même pendant votre sommeil.</p>',
        },
      ],
    },
  ],
};

// ──────────────────────────────────────────────────────────
// 5. MODÈLES DE CERTIFICATS & BADGES OFFICIELS
// ──────────────────────────────────────────────────────────
export const CERTIFICATES_TEMPLATES_CATALOG: CertificateTemplateItem[] = [
  {
    id: 'cert-official-gold-teal',
    title: 'Certificat Officiel de Réussite (Vert/Teal & Or)',
    type: 'CERTIFICATE',
    description:
      'Bordure élégante vert émeraude et dorée, typographie solennelle et sceau d’authenticité.',
    canvasJson: {
      title: 'CERTIFICAT OFFICIEL DE RÉUSSITE',
      subtitle: 'Le présent certificat est décerné avec mention à',
      recipientPlaceholder: '{{contact.name}}',
      reason:
        'Pour avoir validé avec succès l’intégralité des épreuves et acquis pédagogiques du cursus',
      coursePlaceholder: '{{membership.productTitle}}',
      instructorPlaceholder: '{{membership.instructorName}}',
      dateText: 'Délivré officiellement le {{date.issued}}',
      primaryColor: '#0d9488',
      borderColor: '#d97706',
    },
  },
  {
    id: 'cert-modern-minimal-teal',
    title: 'Attestation Moderne de Formation (Épuré Blanc/Teal)',
    type: 'CERTIFICATE',
    description:
      'Design contemporain et épuré, parfait pour les agences, freelances et formations corporate.',
    canvasJson: {
      title: 'ATTESTATION DE COMPÉTENCES',
      subtitle: 'Délivrée en bonne et due forme à',
      recipientPlaceholder: '{{contact.name}}',
      reason:
        'En reconnaissance de l’excellence des résultats et de la maîtrise pratique dans le cadre de la formation',
      coursePlaceholder: '{{membership.productTitle}}',
      instructorPlaceholder: '{{membership.instructorName}}',
      dateText: 'Fait le {{date.issued}}',
      primaryColor: '#0f766e',
      borderColor: '#0d9488',
    },
  },
  {
    id: 'badge-learner-excellence',
    title: 'Badge d’Excellence Apprenant',
    type: 'BADGE',
    description: 'Badge hexagonal distinctif pour honorer les membres les plus assidus et engagés.',
    canvasJson: {
      title: 'BADGE D’EXCELLENCE & ASSIDUITÉ',
      subtitle: 'Attribué à',
      recipientPlaceholder: '{{contact.name}}',
      reason: 'Pour avoir obtenu un score supérieur à 90 % lors des évaluations pratiques',
      coursePlaceholder: '{{membership.productTitle}}',
      instructorPlaceholder: '{{membership.instructorName}}',
      dateText: 'Délivré le {{date.issued}}',
      primaryColor: '#059669',
      borderColor: '#10b981',
    },
  },
];

// Catalogue complet des formations
export const MEMBERSHIPS_TEMPLATES_CATALOG: CourseTemplateItem[] = [
  mlmDuplicationTemplate,
  salesMasteryTemplate,
  vipCoachingTemplate,
  digitalCreatorTemplate,
];

export function getCourseTemplateById(idOrSlug: string): CourseTemplateItem | undefined {
  return MEMBERSHIPS_TEMPLATES_CATALOG.find((t) => t.id === idOrSlug || t.slug === idOrSlug);
}

export function getAllCourseTemplates(): CourseTemplateItem[] {
  return MEMBERSHIPS_TEMPLATES_CATALOG;
}

export function getAllCertificateTemplates(): CertificateTemplateItem[] {
  return CERTIFICATES_TEMPLATES_CATALOG;
}
