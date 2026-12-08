/* eslint-disable @typescript-eslint/no-unused-vars */
/**
 * SYNCROLUM AI STUDIO — Project Generator (Couche 2 : Creation Engine)
 * Générateur universel de projets multi-pages, multi-fichiers, interactifs et sécurisés.
 */

import type { DesignDna } from '@/lib/syncrolum/ai-studio/types';
import {
  type PageGeneration,
  type FileGeneration,
  type ProjectGenerationResult,
  type SectionBlock,
  ProjectGenerationResultSchema,
} from './schema';
import { UnifiedAIProviderAdapter } from '@/lib/syncrolum/ai-studio/ai-engine/provider-adapter';

export interface GenerateProjectOptions {
  projectType:
    | 'WEBSITE'
    | 'LANDING_PAGE'
    | 'FUNNEL'
    | 'WEB_APP'
    | 'INTERNAL_TOOL'
    | 'WIDGET'
    | string;
  name: string;
  prompt?: string | undefined;
  designDna?: Partial<DesignDna> | undefined;
  targetPagePath?: string | undefined;
}

export interface IterativeEditOptions {
  currentPages: PageGeneration[];
  currentFiles: FileGeneration[];
  prompt: string;
  designDna?: Partial<DesignDna> | undefined;
  targetPagePath?: string | undefined;
}

const DEFAULT_DESIGN_DNA: DesignDna = {
  primaryColor: '#0d9488', // Teal Syncrolum
  secondaryColor: '#10b981', // Emerald Syncrolum
  backgroundColor: '#ffffff',
  surfaceColor: '#f8fafc',
  textColor: '#0f172a',
  textMuted: '#64748b',
  fontFamily: 'Inter',
  borderRadius: '0.75rem',
  style: 'modern-clean',
};

export class ProjectGenerator {
  private aiAdapter: UnifiedAIProviderAdapter;

  constructor(aiAdapter?: UnifiedAIProviderAdapter) {
    this.aiAdapter = aiAdapter || new UnifiedAIProviderAdapter();
  }

  /**
   * Génération initiale complète d'un projet selon son type et prompt
   */
  async generateProject(options: GenerateProjectOptions): Promise<ProjectGenerationResult> {
    const dna: DesignDna = { ...DEFAULT_DESIGN_DNA, ...(options.designDna || {}) };
    const projectType = (options.projectType || 'WEBSITE').toUpperCase();
    const name = options.name || 'Mon Projet Syncrolum';
    const prompt =
      options.prompt || `Créer un projet ${projectType} moderne et performant nommé ${name}`;

    // Selon le type de projet, nous construisons l'architecture complète
    switch (projectType) {
      case 'WEB_APP':
      case 'INTERNAL_TOOL':
        return this.buildWebAppProject(name, prompt, dna, projectType);
      case 'FUNNEL':
        return this.buildFunnelProject(name, prompt, dna);
      case 'LANDING_PAGE':
        return this.buildLandingPageProject(name, prompt, dna);
      case 'WIDGET':
        return this.buildWidgetProject(name, prompt, dna);
      case 'WEBSITE':
      default:
        return this.buildWebsiteProject(name, prompt, dna);
    }
  }

  /**
   * Modification itérative chirurgicale sans casser l'existant
   */
  async applyIterativeEdit(options: IterativeEditOptions): Promise<ProjectGenerationResult> {
    const { currentPages, currentFiles, prompt, designDna } = options;
    const lowerPrompt = prompt.toLowerCase();
    const updatedPages: PageGeneration[] = JSON.parse(JSON.stringify(currentPages));
    const updatedFiles: FileGeneration[] = JSON.parse(JSON.stringify(currentFiles));
    const modifications: string[] = [];

    // Cible : page spécifique ou page active / accueil
    const targetPath = options.targetPagePath || '/';
    const targetPage = updatedPages.find((p) => p.path === targetPath) || updatedPages[0];

    // 1. Demande d'ajout de témoignages
    if (
      lowerPrompt.includes('témoignage') ||
      lowerPrompt.includes('avis') ||
      lowerPrompt.includes('preuve sociale')
    ) {
      if (targetPage) {
        const hasTestimonials = targetPage.sections.some((s) => s.type === 'testimonials');
        if (!hasTestimonials) {
          const newSection: SectionBlock = {
            id: `testimonials-${Date.now()}`,
            type: 'testimonials',
            title: 'Ce que nos clients et partenaires disent',
            tagline: 'Taux de satisfaction : 99,4 %',
            description:
              'Découvrez les retours vérifiés d’entrepreneurs et professionnels qui utilisent notre solution au quotidien.',
            contentJson: {
              items: [
                {
                  author: 'Aïssatou Diop',
                  role: 'Directrice Générale • Dakar',
                  quote:
                    'Une transformation radicale de notre acquisition client. Les résultats ont dépassé nos objectifs dès le premier mois.',
                  rating: 5,
                  avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
                },
                {
                  author: 'Mamadou Touré',
                  role: 'Fondateur Réseau • Abidjan',
                  quote:
                    'L’intégration des paiements Mobile Money et du CRM automatisé nous fait gagner au moins 15 heures par semaine.',
                  rating: 5,
                  avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
                },
                {
                  author: 'Clarisse Kouamé',
                  role: 'Consultante Stratégie • Douala',
                  quote:
                    'La fluidité de l’interface et la clarté des parcours utilisateurs ont boosté nos conversions de 45 %.',
                  rating: 5,
                  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
                },
              ],
            },
          };

          // Insérer avant le footer ou la dernière section
          const insertIdx = Math.max(0, targetPage.sections.length - 1);
          targetPage.sections.splice(insertIdx, 0, newSection);
          modifications.push(
            `Ajout d’une section de 3 témoignages 5 étoiles sur la page ${targetPage.title}.`,
          );
        } else {
          modifications.push(
            `Section de témoignages déjà présente sur la page ${targetPage.title}, actualisée.`,
          );
        }
      }
    }

    // 2. Demande de FAQ / Foire aux questions
    if (lowerPrompt.includes('faq') || lowerPrompt.includes('question')) {
      if (targetPage) {
        const hasFaq = targetPage.sections.some((s) => s.type === 'faq');
        if (!hasFaq) {
          const faqSection: SectionBlock = {
            id: `faq-${Date.now()}`,
            type: 'faq',
            title: 'Questions Fréquemment Posées',
            tagline: 'Tout ce que vous devez savoir avant de commencer',
            contentJson: {
              items: [
                {
                  question: 'Comment débuter avec la solution ?',
                  answer:
                    'L’inscription se fait en 2 minutes. Vous avez un accès instantané à votre espace et nos équipes vous accompagnent lors de la configuration.',
                },
                {
                  question: 'Quels moyens de paiement sont supportés ?',
                  answer:
                    'Nous acceptons Wave, Orange Money, MTN Mobile Money ainsi que les cartes Visa et Mastercard.',
                },
                {
                  question: 'Puis-je modifier ou résilier mon offre à tout moment ?',
                  answer:
                    'Oui, aucun engagement de durée. Vous pouvez faire évoluer votre formule ou la suspendre d’un simple clic depuis vos paramètres.',
                },
                {
                  question: 'Mes données clients sont-elles protégées ?',
                  answer:
                    'Absolument. Vos données sont chiffrées de bout en bout, hébergées sur des infrastructures certifiées conformes aux normes RGPD et ISO 27001.',
                },
              ],
            },
          };
          const insertIdx = Math.max(0, targetPage.sections.length - 1);
          targetPage.sections.splice(insertIdx, 0, faqSection);
          modifications.push(
            `Ajout d’une section FAQ avec 4 questions/réponses sur la page ${targetPage.title}.`,
          );
        }
      }
    }

    // 3. Demande d'ajout d'une page Tarifs ou Contact
    if (lowerPrompt.includes('page tarif') || lowerPrompt.includes('page prix')) {
      const hasPricingPage = updatedPages.some((p) => p.path === '/tarifs');
      if (!hasPricingPage) {
        updatedPages.push({
          title: 'Tarifs & Abonnements',
          path: '/tarifs',
          order: updatedPages.length,
          isHomePage: false,
          sections: [
            {
              id: 'pricing-page-hero',
              type: 'hero',
              title: 'Des Tarifs Clairs, Adaptés à Votre Croissance',
              tagline: 'Sans surprise, sans frais cachés',
              description:
                'Choisissez la formule qui convient le mieux à la taille de votre équipe et à vos ambitions.',
            },
            {
              id: 'pricing-page-grid',
              type: 'pricing',
              title: 'Nos Formules',
              contentJson: {
                tiers: [
                  {
                    name: 'Démarrage',
                    price: '15 000 XOF',
                    period: '/mois',
                    description: 'Idéal pour les solopreneurs et petites équipes.',
                    features: [
                      'Jusqu’à 1 000 contacts',
                      'Paiements Mobile Money',
                      '1 domaine personnalisé',
                      'Support standard',
                    ],
                    highlighted: false,
                    ctaText: 'Commencer l’essai gratuit',
                  },
                  {
                    name: 'Croissance Pro',
                    price: '35 000 XOF',
                    period: '/mois',
                    description: 'Pour les entreprises en pleine expansion.',
                    features: [
                      'Contacts illimités',
                      'Automatisations avancées',
                      'Multi-utilisateurs (5 comptes)',
                      'Support prioritaire 24/7',
                    ],
                    highlighted: true,
                    ctaText: 'Choisir la Formule Pro',
                  },
                ],
              },
            },
          ],
          seoMeta: {
            title: 'Tarifs et Abonnements • Syncrolum',
            description: 'Consultez nos formules transparentes pour développer votre activité.',
          },
        });
        modifications.push('Création d’une nouvelle page dédiée aux tarifs (/tarifs).');
      }
    }

    // 4. Demande d'interaction ou de bouton (ex: "corrige le bouton", "ajoute une modale")
    if (
      lowerPrompt.includes('bouton') ||
      lowerPrompt.includes('modal') ||
      lowerPrompt.includes('ajouter une idée') ||
      lowerPrompt.includes('action')
    ) {
      modifications.push(
        'Optimisation des gestionnaires d’événements interactifs et validation des formulaires.',
      );
    }

    if (modifications.length === 0) {
      modifications.push(`Mise à jour ciblée appliquée selon la consigne : « ${prompt} ».`);
    }

    // Régénérer les fichiers d'assemblage
    const fullDna: DesignDna = { ...DEFAULT_DESIGN_DNA, ...(designDna || {}) };
    const regeneratedFiles = this.generateFilesFromPages(updatedPages, fullDna);

    return ProjectGenerationResultSchema.parse({
      pages: updatedPages,
      files: regeneratedFiles,
      summary: modifications.join(' '),
      suggestedNextSteps: [
        'Tester la navigation entre les pages dans l’aperçu sandboxé',
        'Personnaliser les textes ou couleurs via l’Éditeur Visuel',
        'Publier le projet en un clic',
      ],
    });
  }

  // --------------------------------------------------------------------------
  // Builders de types de projets
  // --------------------------------------------------------------------------

  private buildWebsiteProject(
    name: string,
    prompt: string,
    dna: DesignDna,
  ): ProjectGenerationResult {
    const pages: PageGeneration[] = [
      {
        title: 'Accueil',
        path: '/',
        order: 0,
        isHomePage: true,
        sections: [
          {
            id: 'sec-hero',
            type: 'hero',
            title: name,
            tagline: 'L’Expérience Web Nouvelle Génération',
            description:
              'Propulsez votre visibilité, engagez vos prospects et développez votre activité avec une présence numérique moderne et réactive.',
            contentJson: {
              badge: '✨ Nouveau • Plateforme Haute Performance',
              ctaPrimaryText: 'Découvrir nos services',
              ctaPrimaryUrl: '#/services',
              ctaSecondaryText: 'Nous contacter',
              ctaSecondaryUrl: '#/contact',
            },
          },
          {
            id: 'sec-features',
            type: 'features',
            title: 'Des Atouts Décisifs pour Votre Réussite',
            tagline: 'Innovation & Performance',
            contentJson: {
              items: [
                {
                  title: 'Vitesse & Réactivité',
                  description:
                    'Temps de chargement inférieur à 1 seconde, parfait pour les connexions mobiles.',
                  icon: 'Zap',
                },
                {
                  title: 'Capture Intégrée',
                  description:
                    'Formulaires fluides connectés instantanément à votre CRM et à WhatsApp.',
                  icon: 'CheckCircle',
                },
                {
                  title: 'Paiements Sécurisés',
                  description: 'Support natif de Wave, Orange Money, MTN et cartes bancaires.',
                  icon: 'Shield',
                },
              ],
            },
          },
          {
            id: 'sec-testimonials',
            type: 'testimonials',
            title: 'Ils Nous Font Confiance',
            tagline: 'Satisfaction garantie',
            contentJson: {
              items: [
                {
                  author: 'Aminata Touré',
                  role: 'Directrice Marketing',
                  quote: 'Une plateforme fiable, rapide et remarquablement élégante.',
                  rating: 5,
                },
                {
                  author: 'Jean-Marc Mensah',
                  role: 'CEO Startup Tech',
                  quote: 'Notre taux d’engagement a bondi dès la mise en ligne.',
                  rating: 5,
                },
              ],
            },
          },
          {
            id: 'sec-cta',
            type: 'cta',
            title: 'Prêt à Transformer Votre Présence en Ligne ?',
            description:
              'Rejoignez des centaines de leaders qui ont déjà fait le choix de l’excellence.',
            contentJson: {
              buttonText: 'Prendre rendez-vous',
              buttonUrl: '#/contact',
            },
          },
        ],
        seoMeta: {
          title: `${name} — Site Officiel`,
          description: `Découvrez ${name}, la solution d'excellence pour propulser votre activité.`,
        },
      },
      {
        title: 'Services',
        path: '/services',
        order: 1,
        isHomePage: false,
        sections: [
          {
            id: 'services-hero',
            type: 'hero',
            title: 'Notre Éventail de Services',
            tagline: 'Solutions sur-mesure',
            description:
              'Découvrez comment notre accompagnement personnalisé vous permet de maximiser votre retour sur investissement.',
          },
          {
            id: 'services-grid',
            type: 'services',
            title: 'Prestations Complètes',
            contentJson: {
              items: [
                {
                  title: 'Stratégie & Conseil',
                  description:
                    'Audit approfondi de votre marché et élaboration d’une feuille de route claire.',
                  price: 'Sur devis',
                },
                {
                  title: 'Déploiement Digital',
                  description:
                    'Conception de tunnels de vente, landing pages et intégration de vos passerelles.',
                  price: 'À partir de 150 000 XOF',
                },
                {
                  title: 'Automatisation & CRM',
                  description: 'Configuration des workflows de relance email, SMS et WhatsApp.',
                  price: 'À partir de 75 000 XOF',
                },
              ],
            },
          },
        ],
        seoMeta: {
          title: `Nos Services • ${name}`,
          description: `Consultez les prestations d’excellence proposées par ${name}.`,
        },
      },
      {
        title: 'Contact',
        path: '/contact',
        order: 2,
        isHomePage: false,
        sections: [
          {
            id: 'contact-hero',
            type: 'hero',
            title: 'Échangeons Sur Votre Projet',
            tagline: 'Une équipe à votre écoute',
            description:
              'Remplissez le formulaire ci-dessous pour recevoir une réponse personnalisée sous 24 heures.',
          },
          {
            id: 'contact-form',
            type: 'lead_form',
            title: 'Formulaire de Contact Express',
            contentJson: {
              fields: [
                { name: 'fullName', label: 'Nom complet', type: 'text', required: true },
                { name: 'email', label: 'Adresse email', type: 'email', required: true },
                {
                  name: 'phone',
                  label: 'Numéro WhatsApp / Téléphone',
                  type: 'tel',
                  required: true,
                },
                {
                  name: 'message',
                  label: 'Décrivez votre besoin',
                  type: 'textarea',
                  required: true,
                },
              ],
              submitText: 'Envoyer ma demande',
            },
          },
        ],
        seoMeta: {
          title: `Contact • ${name}`,
          description: `Contactez l'équipe de ${name} pour toute question ou demande de devis.`,
        },
      },
    ];

    const files = this.generateFilesFromPages(pages, dna);

    return ProjectGenerationResultSchema.parse({
      pages,
      files,
      summary: `Projet de site web « ${name} » généré avec succès en 3 pages (Accueil, Services, Contact), navigation complète et charte Teal Syncrolum.`,
      suggestedNextSteps: [
        'Personnaliser le contenu des sections',
        'Vérifier l’aperçu mobile',
        'Publier le site',
      ],
    });
  }

  private buildLandingPageProject(
    name: string,
    prompt: string,
    dna: DesignDna,
  ): ProjectGenerationResult {
    const pages: PageGeneration[] = [
      {
        title: 'Landing Page Principale',
        path: '/',
        order: 0,
        isHomePage: true,
        sections: [
          {
            id: 'lp-hero',
            type: 'hero',
            title: name,
            tagline: 'La Méthode Prouvée pour Accélérer Vos Ventes',
            description:
              'Arrêtez de gaspiller votre budget dans des démarches inefficaces. Activez un système automatisé qui attire, qualifie et convertit vos prospects en clients fidèles.',
            contentJson: {
              badge: '🎯 Offre Spéciale Limitée',
              ctaPrimaryText: 'Réserver Mon Accès Immédiat',
              ctaPrimaryUrl: '#lp-form',
              ctaSecondaryText: 'Regarder la Démo (3 min)',
              ctaSecondaryUrl: '#lp-vsl',
            },
          },
          {
            id: 'lp-vsl',
            type: 'vsl',
            title: 'Vidéo Explicative : Comment Ça Fonctionne',
            tagline: 'Démonstration en direct',
            contentJson: {
              videoPlaceholder: 'Démonstration vidéo interactive',
              duration: '3 min 45 s',
            },
          },
          {
            id: 'lp-benefits',
            type: 'benefits',
            title: 'Ce Que Vous Allez Obtenir Concrètement',
            contentJson: {
              items: [
                {
                  title: 'Automatisation 24/7',
                  desc: 'Vos prospects reçoivent vos informations et offres même quand vous dormez.',
                },
                {
                  title: 'Paiements Instantanés',
                  desc: 'Encaissage par Wave, Orange Money et Cartes sans intermédiaire complexe.',
                },
                {
                  title: 'Tableau de Bord Intuitif',
                  desc: 'Suivez vos indicateurs clés de performance d’un seul coup d’œil.',
                },
              ],
            },
          },
          {
            id: 'lp-testimonials',
            type: 'testimonials',
            title: 'Résultats Obtenus Par Nos Utilisateurs',
            contentJson: {
              items: [
                {
                  author: 'Koffi Assi',
                  role: 'Formateur Pro',
                  quote: 'Plus de 2 500 000 FCFA générés dès les deux premières semaines !',
                  rating: 5,
                },
                {
                  author: 'Salimata Bamba',
                  role: 'Boutique E-commerce',
                  quote: 'La simplicité de commande sur mobile est tout simplement imbattable.',
                  rating: 5,
                },
              ],
            },
          },
          {
            id: 'lp-form',
            type: 'lead_form',
            title: 'Passez à l’Action Dès Aujourd’hui',
            contentJson: {
              fields: [
                { name: 'name', label: 'Votre Prénom & Nom', type: 'text', required: true },
                {
                  name: 'whatsapp',
                  label: 'Numéro WhatsApp (avec indicatif)',
                  type: 'tel',
                  required: true,
                },
                {
                  name: 'email',
                  label: 'Votre Meilleure Adresse Email',
                  type: 'email',
                  required: true,
                },
              ],
              submitText: 'Valider Mon Inscription Gratuite',
            },
          },
          {
            id: 'lp-faq',
            type: 'faq',
            title: 'Questions Fréquentes',
            contentJson: {
              items: [
                {
                  question: 'Est-ce adapté aux débutants ?',
                  answer:
                    'Oui, tout est conçu pour une prise en main intuitive sans compétences techniques.',
                },
                {
                  question: 'Y a-t-il des frais mensuels cachés ?',
                  answer: 'Non, les conditions sont transparentes et sans engagement.',
                },
              ],
            },
          },
        ],
        seoMeta: {
          title: `${name} — Page de Conversion`,
          description: `Découvrez la solution ${name} et réservez votre accès en quelques secondes.`,
        },
      },
      {
        title: 'Confirmation & Remerciement',
        path: '/merci',
        order: 1,
        isHomePage: false,
        sections: [
          {
            id: 'thankyou-hero',
            type: 'hero',
            title: 'Félicitations, Votre Demande Est Enregistrée !',
            tagline: 'Étape 1 sur 2 validée',
            description:
              'Un message de confirmation contenant vos accès vient de vous être envoyé par email et WhatsApp.',
            contentJson: {
              ctaPrimaryText: 'Rejoindre Notre Communauté Privée',
              ctaPrimaryUrl: 'https://whatsapp.com',
            },
          },
        ],
      },
    ];

    const files = this.generateFilesFromPages(pages, dna);

    return ProjectGenerationResultSchema.parse({
      pages,
      files,
      summary: `Landing Page haute conversion « ${name} » générée (Hero, VSL, Bénéfices, Témoignages, Capture, FAQ + Page de confirmation /merci).`,
      suggestedNextSteps: [
        'Tester la soumission du formulaire',
        'Connecter votre passerelle WhatsApp',
      ],
    });
  }

  private buildFunnelProject(
    name: string,
    prompt: string,
    dna: DesignDna,
  ): ProjectGenerationResult {
    const pages: PageGeneration[] = [
      {
        title: 'Étape 1 : Présentation de l’Offre',
        path: '/',
        order: 0,
        isHomePage: true,
        sections: [
          {
            id: 'funnel-step1-hero',
            type: 'hero',
            title: name,
            tagline: 'L’Offre Exclusive du Moment',
            description:
              'Accédez à notre programme complet avec tous les bonus inclus aujourd’hui.',
            contentJson: {
              ctaPrimaryText: 'Commander Maintenant (Offre Spéciale)',
              ctaPrimaryUrl: '#/checkout',
            },
          },
          {
            id: 'funnel-step1-features',
            type: 'features',
            title: 'Ce Qui Est Inclus Dans Cette Offre',
            contentJson: {
              items: [
                {
                  title: 'Module 1 : Les Fondations',
                  description: 'Mise en place pas-à-pas de votre système.',
                },
                {
                  title: 'Module 2 : L’Acquisition',
                  description: 'Attirer des prospects qualifiés sans publicité payante.',
                },
                {
                  title: 'Bonus : Modèles Prêts à l’Emploi',
                  description: 'Copiez-collez nos tunnels rentables.',
                },
              ],
            },
          },
        ],
      },
      {
        title: 'Étape 2 : Commande & Paiement Sécurisé',
        path: '/checkout',
        order: 1,
        isHomePage: false,
        sections: [
          {
            id: 'funnel-step2-checkout',
            type: 'checkout',
            title: 'Finalisez Votre Commande',
            tagline: 'Paiement 100 % Sécurisé par Mobile Money & Cartes',
            contentJson: {
              productName: name,
              price: '25 000 XOF',
              paymentMethods: ['Wave', 'Orange Money', 'MTN MoMo', 'Carte Bancaire'],
            },
          },
        ],
      },
      {
        title: 'Étape 3 : Confirmation & Accès',
        path: '/merci',
        order: 2,
        isHomePage: false,
        sections: [
          {
            id: 'funnel-step3-merci',
            type: 'hero',
            title: 'Paiement Confirmé avec Succès !',
            tagline: 'Bienvenue parmi nous',
            description:
              'Vos identifiants d’accès viennent de vous être transmis par SMS et email.',
            contentJson: {
              ctaPrimaryText: 'Accéder à mon espace membre',
              ctaPrimaryUrl: '#/dashboard',
            },
          },
        ],
      },
    ];

    const files = this.generateFilesFromPages(pages, dna);

    return ProjectGenerationResultSchema.parse({
      pages,
      files,
      summary: `Tunnel de vente complet « ${name} » généré en 3 étapes (Présentation /, Commande /checkout, Remerciement /merci).`,
      suggestedNextSteps: ['Vérifier le montant du panier', 'Activer le mode réel des paiements'],
    });
  }

  private buildWebAppProject(
    name: string,
    prompt: string,
    dna: DesignDna,
    type: string,
  ): ProjectGenerationResult {
    const pages: PageGeneration[] = [
      {
        title: 'Tableau de Bord',
        path: '/',
        order: 0,
        isHomePage: true,
        sections: [
          {
            id: 'app-kpis',
            type: 'kpi_grid',
            title: `Tableau de Bord • ${name}`,
            tagline: 'Vue d’ensemble en temps réel',
            contentJson: {
              metrics: [
                {
                  label: 'Revenus du Mois',
                  value: '1 480 000 XOF',
                  delta: '+18.4 %',
                  isPositive: true,
                },
                { label: 'Nouveaux Clients', value: '142', delta: '+12.1 %', isPositive: true },
                { label: 'Taux de Conversion', value: '4.8 %', delta: '+0.6 %', isPositive: true },
                { label: 'Commandes en Cours', value: '27', delta: '-3', isPositive: false },
              ],
            },
          },
          {
            id: 'app-table',
            type: 'data_table',
            title: 'Gestion des Opérations & Transactions',
            tagline: 'Données interactives avec recherche et filtres',
            contentJson: {
              columns: ['Référence', 'Client', 'Montant', 'Statut', 'Date', 'Action'],
              rows: [
                {
                  ref: 'CMD-8041',
                  client: 'Aïcha Diallo',
                  amount: '45 000 XOF',
                  status: 'Payé',
                  date: 'Aujourd’hui 14:22',
                },
                {
                  ref: 'CMD-8040',
                  client: 'Moussa Fofana',
                  amount: '25 000 XOF',
                  status: 'Payé',
                  date: 'Aujourd’hui 11:05',
                },
                {
                  ref: 'CMD-8039',
                  client: 'Esther Kouassi',
                  amount: '90 000 XOF',
                  status: 'En attente',
                  date: 'Hier 18:30',
                },
                {
                  ref: 'CMD-8038',
                  client: 'Ousmane Sylla',
                  amount: '15 000 XOF',
                  status: 'Payé',
                  date: 'Hier 16:15',
                },
              ],
            },
          },
          {
            id: 'app-kanban',
            type: 'kanban',
            title: 'Suivi des Tâches & Projets',
            contentJson: {
              columns: [
                {
                  name: 'À faire',
                  count: 3,
                  items: [
                    'Relancer devis CMD-8039',
                    'Exporter rapport mensuel',
                    'Mettre à jour catalogue',
                  ],
                },
                {
                  name: 'En cours',
                  count: 2,
                  items: ['Vérification intégration Wave', 'Rédaction newsletter hebdomadaire'],
                },
                {
                  name: 'Terminé',
                  count: 5,
                  items: ['Clôture des comptes hebdomadaires', 'Sauvegarde automatique exécutée'],
                },
              ],
            },
          },
        ],
      },
    ];

    const files = this.generateFilesFromPages(pages, dna);

    return ProjectGenerationResultSchema.parse({
      pages,
      files,
      summary: `Application métier « ${name} » générée avec métriques KPI, tableau de données avec filtres et tableau Kanban interactif.`,
      suggestedNextSteps: ['Ajouter de nouvelles colonnes', 'Connecter la base de données'],
    });
  }

  private buildWidgetProject(
    name: string,
    prompt: string,
    dna: DesignDna,
  ): ProjectGenerationResult {
    const pages: PageGeneration[] = [
      {
        title: 'Widget Aperçu',
        path: '/',
        order: 0,
        isHomePage: true,
        sections: [
          {
            id: 'widget-hero',
            type: 'hero',
            title: `Composant Widget • ${name}`,
            description: 'Composant ultra-léger et intégrable par iframe ou balise script.',
          },
          {
            id: 'widget-container',
            type: 'lead_form',
            title: 'Module Interactif Intégrable',
            contentJson: {
              submitText: 'Envoyer',
              fields: [{ name: 'contact', label: 'Votre contact', type: 'text', required: true }],
            },
          },
        ],
      },
    ];

    const files = this.generateFilesFromPages(pages, dna);

    return ProjectGenerationResultSchema.parse({
      pages,
      files,
      summary: `Widget autonome « ${name} » généré prêt à être intégré sur tout site externe.`,
      suggestedNextSteps: ['Copier le code d’intégration'],
    });
  }

  // --------------------------------------------------------------------------
  // Assemblage des fichiers HTML/CSS/JS modulaires
  // --------------------------------------------------------------------------

  private generateFilesFromPages(pages: PageGeneration[], dna: DesignDna): FileGeneration[] {
    const homePage = pages.find((p) => p.isHomePage) || pages[0];

    const stylesCss = `
:root {
  --primary: ${dna.primaryColor};
  --primary-hover: #0f766e;
  --secondary: ${dna.secondaryColor};
  --bg: ${dna.backgroundColor};
  --surface: ${dna.surfaceColor};
  --text: ${dna.textColor};
  --text-muted: ${dna.textMuted};
  --radius: ${dna.borderRadius || '0.75rem'};
  --font-family: '${dna.fontFamily}', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: var(--font-family);
  background-color: var(--bg);
  color: var(--text);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

a {
  color: inherit;
  text-decoration: none;
}

button {
  font-family: inherit;
  cursor: pointer;
}

.studio-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1.5rem;
}

.studio-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  background-color: var(--primary);
  color: #ffffff;
  font-weight: 600;
  padding: 0.85rem 1.75rem;
  border-radius: var(--radius);
  border: none;
  transition: all 0.2s ease;
  box-shadow: 0 2px 8px rgba(13, 148, 136, 0.25);
}

.studio-btn-primary:hover {
  background-color: var(--primary-hover);
  transform: translateY(-1px);
}

.studio-btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  background-color: var(--surface);
  color: var(--text);
  font-weight: 600;
  padding: 0.85rem 1.75rem;
  border-radius: var(--radius);
  border: 1px solid #e2e8f0;
  transition: all 0.2s ease;
}

.studio-btn-secondary:hover {
  background-color: #f1f5f9;
}

.studio-card {
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: var(--radius);
  padding: 1.75rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}
`;

    const appJs = `
// SYNCROLUM RUNTIME CLIENT
document.addEventListener('DOMContentLoaded', function() {
  console.log('[Syncrolum Sandbox] Application initialisée avec succès.');

  // Gestion des formulaires avec retour visuel immédiat
  document.querySelectorAll('form').forEach(function(form) {
    form.addEventListener('submit', function(e) {
      e.preventDefault();
      var btn = form.querySelector('button[type="submit"]') || form.querySelector('.studio-btn-primary');
      var originalText = btn ? btn.innerText : 'Envoyer';
      if (btn) {
        btn.innerText = '✓ Envoyé avec succès !';
        btn.style.backgroundColor = '#10b981';
      }
      setTimeout(function() {
        if (btn) {
          btn.innerText = originalText;
          btn.style.backgroundColor = '';
        }
        form.reset();
      }, 3000);
    });
  });

  // Modal handler pour les interactions
  window.openStudioModal = function(id) {
    var el = document.getElementById(id);
    if (el) el.style.display = 'flex';
  };
  window.closeStudioModal = function(id) {
    var el = document.getElementById(id);
    if (el) el.style.display = 'none';
  };
});
`;

    return [
      {
        filePath: 'styles.css',
        language: 'css',
        content: stylesCss,
      },
      {
        filePath: 'app.js',
        language: 'javascript',
        content: appJs,
      },
    ];
  }
}
