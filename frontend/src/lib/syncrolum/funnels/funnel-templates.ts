import type { Prisma, PrismaClient } from '@prisma/client';
import type { Block } from '@/lib/syncrolum/site-blocks';

export type FunnelType =
  | 'LEAD_GEN'
  | 'LEAD_MAGNET'
  | 'WEBINAR'
  | 'SALES'
  | 'UPSELL_DOWNSELL'
  | 'SUBSCRIPTION'
  | 'COURSE_LAUNCH'
  | 'BOOKING'
  | 'AFFILIATE'
  | 'RETENTION';

export type FunnelStepType =
  | 'OPTIN'
  | 'PRESENTATION'
  | 'SALES'
  | 'CHECKOUT'
  | 'UPSELL'
  | 'DOWNSELL'
  | 'WEBINAR'
  | 'BOOKING'
  | 'THANK_YOU';

export type FunnelOfferType = 'MAIN' | 'ORDER_BUMP' | 'UPSELL' | 'DOWNSELL' | 'SUBSCRIPTION';

export interface TemplateOfferDef {
  offerType: FunnelOfferType;
  title: string;
  description?: string;
  priceXof: number;
  billingCycle?: 'ONE_TIME' | 'MONTHLY' | 'YEARLY';
  applyTag?: string;
}

export interface TemplateStepDef {
  name: string;
  slug: string;
  stepType: FunnelStepType;
  position: number;
  defaultContent: Block[];
  nextStepIndex?: number; // Index in template steps array
  altStepIndex?: number; // Index in template steps array (for Downsell / Refusal)
  defaultOffers?: TemplateOfferDef[];
}

export interface FunnelTemplate {
  key: FunnelType;
  name: string;
  description: string;
  badge: string;
  steps: TemplateStepDef[];
}

export const FUNNEL_TEMPLATES: Record<FunnelType, FunnelTemplate> = {
  LEAD_GEN: {
    key: 'LEAD_GEN',
    name: 'Lead Generation Simple',
    description:
      'Capture rapide de prospects qualifiés avec redirection vers une page de remerciement et déclenchement DAG.',
    badge: 'Acquisition',
    steps: [
      {
        name: 'Page de Capture (Opt-in)',
        slug: 'optin',
        stepType: 'OPTIN',
        position: 0,
        nextStepIndex: 1,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Découvrez la Méthode pour Développer votre Réseau en Afrique',
            subtitle: 'Remplissez vos coordonnées pour recevoir votre accès immédiat.',
            ctaLabel: 'Accéder maintenant',
          },
          {
            kind: 'features',
            title: 'Ce que vous allez découvrir',
            items: [
              {
                title: 'Automatisation WhatsApp',
                body: 'Qualifiez vos prospects sans y passer vos journées.',
              },
              {
                title: 'Duplication Éprouvée',
                body: 'Le plan étape par étape pour aider vos filleuls à démarrer.',
              },
              {
                title: 'Encaissement Mobile Money',
                body: 'Recevez vos commissions directement sur Wave ou Orange Money.',
              },
            ],
          },
        ],
      },
      {
        name: 'Page de Remerciement',
        slug: 'merci',
        stepType: 'THANK_YOU',
        position: 1,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Félicitations ! Vos informations ont été transmises.',
            subtitle:
              'Un message de confirmation vient de vous être envoyé. Vérifiez votre WhatsApp.',
            ctaLabel: "Retour à l'accueil",
            ctaHref: '/',
          },
        ],
      },
    ],
  },

  LEAD_MAGNET: {
    key: 'LEAD_MAGNET',
    name: 'Lead Magnet (Guide PDF Offert)',
    description:
      'Échangez un guide PDF ou une checklist contre les coordonnées du prospect avec livraison instantanée.',
    badge: 'Autorité',
    steps: [
      {
        name: 'Téléchargement du Guide',
        slug: 'guide-gratuit',
        stepType: 'OPTIN',
        position: 0,
        nextStepIndex: 1,
        defaultContent: [
          {
            kind: 'hero',
            title: "Le Guide Gratuit : 10 Scripts Prêts à l'Emploi pour Closer sur WhatsApp",
            subtitle: "Téléchargez gratuitement votre exemplaire PDF dès aujourd'hui.",
            ctaLabel: 'Télécharger mon Guide PDF',
          },
        ],
      },
      {
        name: 'Merci & Téléchargement',
        slug: 'merci-telechargement',
        stepType: 'THANK_YOU',
        position: 1,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Votre Guide PDF est Prêt !',
            subtitle: 'Cliquez sur le lien ci-dessous pour lancer le téléchargement immédiat.',
            ctaLabel: 'Télécharger le PDF maintenant',
            ctaHref: '#telecharger',
          },
        ],
      },
    ],
  },

  WEBINAR: {
    key: 'WEBINAR',
    name: 'Webinaire & Masterclass',
    description:
      'Tunnel complet pour vos présentations en ligne (inscription, rappels programmés et diffusion).',
    badge: 'Événement',
    steps: [
      {
        name: 'Inscription Webinaire',
        slug: 'inscription',
        stepType: 'OPTIN',
        position: 0,
        nextStepIndex: 1,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Masterclass Exclusive : Comment Bâtir une Équipe de 1 000 Distributeurs',
            subtitle: 'Places limitées. Réservez votre place pour la prochaine session en direct.',
            ctaLabel: 'Réserver ma place gratuite',
          },
        ],
      },
      {
        name: "Confirmation d'Inscription",
        slug: 'confirmation',
        stepType: 'PRESENTATION',
        position: 1,
        nextStepIndex: 2,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Votre place est confirmée !',
            subtitle:
              'Bloquez la date dans votre agenda et rejoignez le groupe WhatsApp des participants.',
            ctaLabel: 'Rejoindre le Groupe VIP WhatsApp',
            ctaHref: 'https://chat.whatsapp.com/',
          },
        ],
      },
      {
        name: 'Salle de Conférence (Live & Replay)',
        slug: 'salle-live',
        stepType: 'WEBINAR',
        position: 2,
        nextStepIndex: 3,
        defaultContent: [
          {
            kind: 'hero',
            title: 'La Session est en Cours...',
            subtitle: 'Regardez la présentation ci-dessous et prenez des notes attentives.',
          },
        ],
      },
      {
        name: 'Offre Spéciale Webinaire',
        slug: 'offre-speciale',
        stepType: 'CHECKOUT',
        position: 3,
        defaultContent: [
          {
            kind: 'hero',
            title: "Profitez de l'Offre Spéciale Session Live",
            subtitle: 'Tarif exceptionnel réservé aux participants de la masterclass.',
          },
        ],
        defaultOffers: [
          {
            offerType: 'MAIN',
            title: 'Pack Accélération Leader MLM',
            description: 'Accès complet au système de duplication + templates de prospection.',
            priceXof: 35000,
            applyTag: 'ACHAT_WEBINAIRE',
          },
        ],
      },
    ],
  },

  SALES: {
    key: 'SALES',
    name: 'Tunnel de Vente Directe',
    description:
      'Tunnel classique à forte conversion : Page de vente VSL, bon de commande Bictorys/Stripe et confirmation.',
    badge: 'Conversion',
    steps: [
      {
        name: 'Page de Vente (VSL)',
        slug: 'presentation',
        stepType: 'SALES',
        position: 0,
        nextStepIndex: 1,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Le Système Clé en Main pour Dominer votre Marché',
            subtitle: 'Découvrez la présentation complète en vidéo.',
            ctaLabel: 'Commander maintenant',
            ctaHref: 'commande',
          },
        ],
      },
      {
        name: 'Bon de Commande Sécurisé',
        slug: 'commande',
        stepType: 'CHECKOUT',
        position: 1,
        nextStepIndex: 2,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Finalisez votre Commande en Toute Sécurité',
            subtitle: 'Paiement direct par Wave, Orange Money, MTN MoMo ou Carte Bancaire.',
          },
        ],
        defaultOffers: [
          {
            offerType: 'MAIN',
            title: 'Programme Démarrage Pro',
            description: 'La formation intégrale et les outils de prospection.',
            priceXof: 25000,
            applyTag: 'CLIENT_PRO',
          },
        ],
      },
      {
        name: 'Confirmation de Commande',
        slug: 'merci',
        stepType: 'THANK_YOU',
        position: 2,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Paiement Confirmé avec Succès !',
            subtitle: 'Votre reçu et vos accès vous ont été envoyés par email et SMS.',
            ctaLabel: 'Accéder à mon espace',
            ctaHref: '/app/dashboard',
          },
        ],
      },
    ],
  },

  UPSELL_DOWNSELL: {
    key: 'UPSELL_DOWNSELL',
    name: 'Tunnel Upsell / Downsell Maximiseur de Panier',
    description:
      'Le tunnel le plus rentable : Page de vente, Order Bump, Upsell exclusif et Downsell de rattrapage.',
    badge: 'Rentabilité Max',
    steps: [
      {
        name: 'Page de Vente Principale',
        slug: 'presentation',
        stepType: 'SALES',
        position: 0,
        nextStepIndex: 1,
        defaultContent: [
          {
            kind: 'hero',
            title: "Prenez une Longueur d'Avance sur vos Concurrents",
            subtitle: 'La formule complète pour décupler vos résultats dès ce mois-ci.',
            ctaLabel: 'Je commande le Pack',
            ctaHref: 'commande',
          },
        ],
      },
      {
        name: 'Bon de Commande (+ Order Bump)',
        slug: 'commande',
        stepType: 'CHECKOUT',
        position: 1,
        nextStepIndex: 2, // Vers Upsell
        defaultContent: [
          {
            kind: 'hero',
            title: 'Vos Coordonnées de Livraison & Paiement',
            subtitle: 'Paiement 100 % sécurisé par Mobile Money ou Carte.',
          },
        ],
        defaultOffers: [
          {
            offerType: 'MAIN',
            title: 'Pack Initial Leader',
            description: 'Le pack de démarrage indispensable.',
            priceXof: 20000,
            applyTag: 'PACK_INITIAL',
          },
          {
            offerType: 'ORDER_BUMP',
            title: 'Option VIP : 100 Fiches Prospects Exclusives',
            description: 'Ajoutez 100 contacts qualifiés à votre commande en un clic.',
            priceXof: 7500,
            applyTag: 'BUMP_CONTACTS',
          },
        ],
      },
      {
        name: 'Offre Spéciale Unique (Upsell)',
        slug: 'upsell-vip',
        stepType: 'UPSELL',
        position: 2,
        nextStepIndex: 4, // Si Oui -> Page Merci
        altStepIndex: 3, // Si Non -> Downsell
        defaultContent: [
          {
            kind: 'hero',
            title: "ATTENDEZ ! Votre commande n'est pas tout à fait terminée...",
            subtitle: 'Accédez au Mastermind Privé Annuel à -50 % uniquement sur cette page.',
            ctaLabel: 'OUI ! Ajouter le Mastermind à ma commande',
          },
        ],
        defaultOffers: [
          {
            offerType: 'UPSELL',
            title: 'Adhésion Annuelle Mastermind Élite',
            description: 'Coaching bimensuel en direct et accès au réseau fermé des Top Leaders.',
            priceXof: 50000,
            applyTag: 'UPSELL_MASTERMIND',
          },
        ],
      },
      {
        name: 'Offre Alternative (Downsell)',
        slug: 'downsell-coaching',
        stepType: 'DOWNSELL',
        position: 3,
        nextStepIndex: 4, // Vers Page Merci
        altStepIndex: 4, // Vers Page Merci
        defaultContent: [
          {
            kind: 'hero',
            title: 'Une Dernière Proposition Accessible...',
            subtitle:
              "Profitez d'une session de coaching individuel de 60 minutes à tarif préférentiel.",
            ctaLabel: 'OUI, je réserve ma session',
          },
        ],
        defaultOffers: [
          {
            offerType: 'DOWNSELL',
            title: 'Session Diagnostic Privée (60 min)',
            description: 'Audit personnalisé de votre plan de prospection.',
            priceXof: 15000,
            applyTag: 'DOWNSELL_COACHING',
          },
        ],
      },
      {
        name: 'Récapitulatif & Remerciements',
        slug: 'merci',
        stepType: 'THANK_YOU',
        position: 4,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Merci pour votre Confiance !',
            subtitle:
              'Votre commande a été traitée avec succès. Vous recevrez le lien de suivi par WhatsApp.',
            ctaLabel: 'Accéder à mon tableau de bord',
            ctaHref: '/app/dashboard',
          },
        ],
      },
    ],
  },

  SUBSCRIPTION: {
    key: 'SUBSCRIPTION',
    name: 'Abonnement & Communauté Récurrente',
    description:
      'Vendez une adhésion récurrente (mensuelle ou annuelle) avec gestion des relances Mobile Money.',
    badge: 'Revenu Récurrent',
    steps: [
      {
        name: 'Présentation du Club Privé',
        slug: 'presentation',
        stepType: 'PRESENTATION',
        position: 0,
        nextStepIndex: 1,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Rejoignez le Cercle des Leaders Africains',
            subtitle: 'Un accompagnement continu chaque mois pour scaler votre réseau.',
            ctaLabel: 'Rejoindre le Club',
            ctaHref: 'adhesion',
          },
        ],
      },
      {
        name: "Formulaire d'Adhésion Récurrente",
        slug: 'adhesion',
        stepType: 'CHECKOUT',
        position: 1,
        nextStepIndex: 2,
        defaultContent: [
          {
            kind: 'hero',
            title: "Choisissez votre Formule d'Abonnement",
            subtitle: 'Sans engagement. Annulable à tout moment en un clic.',
          },
        ],
        defaultOffers: [
          {
            offerType: 'SUBSCRIPTION',
            title: 'Abonnement Mensuel Club Leader',
            description: 'Accès continu aux lives hebdomadaires et aux outils IA.',
            priceXof: 10000,
            billingCycle: 'MONTHLY',
            applyTag: 'MEMBRE_CLUB_ACTIF',
          },
        ],
      },
      {
        name: 'Bienvenue au Club',
        slug: 'bienvenue',
        stepType: 'THANK_YOU',
        position: 2,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Bienvenue dans la Communauté !',
            subtitle:
              'Votre abonnement est actif. Rejoignez immédiatement notre canal Telegram / WhatsApp privé.',
            ctaLabel: 'Rejoindre le Groupe VIP',
            ctaHref: 'https://t.me/',
          },
        ],
      },
    ],
  },

  COURSE_LAUNCH: {
    key: 'COURSE_LAUNCH',
    name: 'Lancement de Formation Vidéo',
    description:
      'Tunnel interconnecté directement avec le module Formations (P2) : après paiement, un magic link WhatsApp est généré automatiquement.',
    badge: 'E-Learning P2',
    steps: [
      {
        name: 'Page de Présentation de la Formation',
        slug: 'formation',
        stepType: 'SALES',
        position: 0,
        nextStepIndex: 1,
        defaultContent: [
          {
            kind: 'hero',
            title: 'La Formation Complète : Maîtrisez la Duplication en 48 Heures',
            subtitle:
              "Tous les modules vidéo, scripts à copier-coller et l'assistance de notre Coach IA dédié.",
            ctaLabel: 'Obtenir mon Accès Immédiat',
            ctaHref: 'commande',
          },
        ],
      },
      {
        name: 'Validation de la Commande',
        slug: 'commande',
        stepType: 'CHECKOUT',
        position: 1,
        nextStepIndex: 2,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Accédez à la Formation Intégrale',
            subtitle: 'Votre lien de visionnage sécurisé sera créé instantanément après règlement.',
          },
        ],
        defaultOffers: [
          {
            offerType: 'MAIN',
            title: 'Accès Formation Plan 48h Élite',
            description: 'Accès à vie aux vidéos + support du Coach Duplication IA.',
            priceXof: 15000,
            applyTag: 'ELEVE_PLAN_48H',
          },
        ],
      },
      {
        name: 'Accès Immédiat à vos Cours',
        slug: 'acces-cours',
        stepType: 'THANK_YOU',
        position: 2,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Votre Inscription est Validée !',
            subtitle: "Un lien magique d'accès sans mot de passe vous a été envoyé sur WhatsApp.",
            ctaLabel: 'Commencer la Formation',
            ctaHref: '/app/memberships',
          },
        ],
      },
    ],
  },

  BOOKING: {
    key: 'BOOKING',
    name: 'Prise de Rendez-vous Stratégique',
    description:
      'Tunnel de qualification avec calendrier intégré pour réserver un appel téléphonique ou visio.',
    badge: 'Closing',
    steps: [
      {
        name: "Présentation de l'Appel Stratégique",
        slug: 'session-strategique',
        stepType: 'PRESENTATION',
        position: 0,
        nextStepIndex: 1,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Réservez votre Session Diagnostic Offerte de 30 Minutes',
            subtitle:
              'Nous analyserons ensemble vos blocages et établirons votre plan de prospection personnalisé.',
            ctaLabel: 'Choisir mon créneau horaire',
            ctaHref: 'calendrier',
          },
        ],
      },
      {
        name: 'Sélection du Créneau sur Calendrier',
        slug: 'calendrier',
        stepType: 'BOOKING',
        position: 1,
        nextStepIndex: 2,
        defaultContent: [
          {
            kind: 'hero',
            title: "Choisissez la Date et l'Heure qui vous Conviennent",
            subtitle: 'Le calendrier synchronisé réserve immédiatement votre session.',
          },
        ],
      },
      {
        name: 'Rendez-vous Confirmé',
        slug: 'confirmation-rdv',
        stepType: 'THANK_YOU',
        position: 2,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Votre Rendez-vous est Enregistré !',
            subtitle: "Un rappel par SMS vous sera envoyé 1 heure avant l'appel.",
            ctaLabel: 'Ajouter à mon agenda Google',
            ctaHref: 'https://calendar.google.com/',
          },
        ],
      },
    ],
  },

  AFFILIATE: {
    key: 'AFFILIATE',
    name: 'Bridge Page Affiliation',
    description:
      "Page passerelle pour poser le cookie d'affiliation, capturer le prospect et le rediriger vers le lien partenaire.",
    badge: 'Affiliation',
    steps: [
      {
        name: 'Bridge Page (Capture & Recommandation)',
        slug: 'decouverte',
        stepType: 'OPTIN',
        position: 0,
        nextStepIndex: 1,
        defaultContent: [
          {
            kind: 'hero',
            title: "Pourquoi j'utilise ce Système pour Générer des Revenus Passifs",
            subtitle:
              "Découvrez mon retour d'expérience en toute transparence avant de vous inscrire.",
            ctaLabel: "Accéder à l'offre partenaire",
            ctaHref: 'redirection',
          },
        ],
      },
      {
        name: 'Redirection Partenaire Sécurisée',
        slug: 'redirection',
        stepType: 'PRESENTATION',
        position: 1,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Redirection en cours vers le site officiel...',
            subtitle:
              'Si la redirection ne démarre pas dans 5 secondes, cliquez sur le bouton ci-dessous.',
            ctaLabel: 'Continuer vers le site officiel',
            ctaHref: '#',
          },
        ],
      },
    ],
  },

  RETENTION: {
    key: 'RETENTION',
    name: 'Fidélisation & Réactivation VIP',
    description:
      'Offre exclusive réservée aux anciens clients ou filleuls inactifs pour relancer leur engagement.',
    badge: 'Rétention',
    steps: [
      {
        name: 'Offre VIP Réservée',
        slug: 'offre-vip',
        stepType: 'SALES',
        position: 0,
        nextStepIndex: 1,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Une Surprise Spéciale pour notre Cercle Privilégié',
            subtitle:
              "Cette page n'est pas accessible au public. Bénéficiez de 40 % de réduction de réactivation.",
            ctaLabel: 'Profiter de mon tarif réservé',
            ctaHref: 'commande-express',
          },
        ],
      },
      {
        name: 'Commande Express Mobile Money',
        slug: 'commande-express',
        stepType: 'CHECKOUT',
        position: 1,
        nextStepIndex: 2,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Règlement Rapide en 1 Clic',
            subtitle: 'Validation instantanée par Wave, Orange Money ou MTN.',
          },
        ],
        defaultOffers: [
          {
            offerType: 'MAIN',
            title: 'Pack Réactivation Leader',
            description: '30 jours de reprise en main et nouveau kit de prospection.',
            priceXof: 12000,
            applyTag: 'CLIENT_REACTIVITY',
          },
        ],
      },
      {
        name: 'Félicitations pour votre Retour',
        slug: 'merci-retour',
        stepType: 'THANK_YOU',
        position: 2,
        defaultContent: [
          {
            kind: 'hero',
            title: 'Ravi de vous retrouver parmi nous !',
            subtitle:
              'Votre compte a été réactivé. Votre conseiller vous contactera dans la journée.',
            ctaLabel: 'Accéder à mon espace',
            ctaHref: '/app/dashboard',
          },
        ],
      },
    ],
  },
};

/**
 * Instancie atomiquement un Funnel à partir d'un template avec toutes ses étapes,
 * leurs contenus de blocs et leurs liaisons de routage conditionnel (nextStepId / altStepId).
 */
export async function instantiateFunnelFromTemplate({
  prisma,
  organizationId,
  templateKey,
  name,
  customSlug,
}: {
  prisma: PrismaClient | Prisma.TransactionClient;
  organizationId: string;
  templateKey: FunnelType;
  name?: string;
  customSlug?: string;
}) {
  const template = FUNNEL_TEMPLATES[templateKey] || FUNNEL_TEMPLATES.SALES;
  const funnelName = name?.trim() || template.name;
  const slug =
    customSlug?.trim() ||
    `${funnelName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString(36).slice(-4)}`;

  const runTransaction = async <T>(
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> => {
    const p = prisma as PrismaClient;
    if ('$transaction' in p && typeof p.$transaction === 'function') {
      return p.$transaction(fn);
    }
    return fn(prisma as Prisma.TransactionClient);
  };

  return runTransaction(async (tx: Prisma.TransactionClient) => {
    // 1. Création du Funnel principal
    const funnel = await tx.funnel.create({
      data: {
        organizationId,
        name: funnelName,
        slug,
        type: template.key,
        status: 'DRAFT',
        settings: {
          seoTitle: funnelName,
          metaDescription: template.description,
        },
      },
    });

    // 2. Première passe : création des étapes avec leurs blocs par défaut
    const createdSteps: Array<{ id: string; stepDef: TemplateStepDef }> = [];

    for (const stepDef of template.steps) {
      const step = await tx.funnelStep.create({
        data: {
          funnelId: funnel.id,
          name: stepDef.name,
          slug: stepDef.slug,
          stepType: stepDef.stepType,
          position: stepDef.position,
          contentJson: stepDef.defaultContent as unknown as Prisma.InputJsonValue,
          abTestEnabled: false,
          abSplitPercent: 50,
        },
      });

      // Création des offres par défaut si spécifiées
      if (stepDef.defaultOffers && stepDef.defaultOffers.length > 0) {
        for (const offer of stepDef.defaultOffers) {
          await tx.funnelOffer.create({
            data: {
              stepId: step.id,
              offerType: offer.offerType,
              title: offer.title,
              description: offer.description ?? null,
              priceXof: offer.priceXof,
              billingCycle: offer.billingCycle ?? 'ONE_TIME',
              applyTag: offer.applyTag ?? null,
            },
          });
        }
      }

      createdSteps.push({ id: step.id, stepDef });
    }

    // 3. Deuxième passe : résolution et liaison des routages conditionnels (nextStepId / altStepId)
    for (const item of createdSteps) {
      const { stepDef } = item;
      let nextStepId: string | null = null;
      let altStepId: string | null = null;

      if (typeof stepDef.nextStepIndex === 'number' && createdSteps[stepDef.nextStepIndex]) {
        nextStepId = createdSteps[stepDef.nextStepIndex]?.id ?? null;
      }
      if (typeof stepDef.altStepIndex === 'number' && createdSteps[stepDef.altStepIndex]) {
        altStepId = createdSteps[stepDef.altStepIndex]?.id ?? null;
      }

      if (nextStepId || altStepId) {
        await tx.funnelStep.update({
          where: { id: item.id },
          data: {
            ...(nextStepId ? { nextStepId } : {}),
            ...(altStepId ? { altStepId } : {}),
          },
        });
      }
    }

    return funnel;
  });
}
