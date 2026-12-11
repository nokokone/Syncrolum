/**
 * SYNCROLUM AI STUDIO — Bibliothèque de Blocs & Sections (Blocks Library)
 * Catalogue complet de composants prédéfinis prêts à insérer en 1 clic et helpers de manipulation.
 */

import type { SectionBlock, SectionBlockType } from '@/lib/ai-studio/creation-engine/schema';

export interface BlockTemplate {
  type: SectionBlockType;
  title: string;
  category: 'SECTIONS' | 'ELEMENTS';
  icon: string;
  description: string;
  defaultData: Omit<SectionBlock, 'id'>;
}

export const BLOCKS_CATALOG: BlockTemplate[] = [
  // ─── SECTIONS MAJEURES ──────────────────────────────────────────────────
  {
    type: 'hero',
    title: 'Section Hero',
    category: 'SECTIONS',
    icon: 'Sparkles',
    description: 'En-tête principal à fort impact avec titre, badge et boutons d’action.',
    defaultData: {
      type: 'hero',
      title: 'Accélérez Votre Croissance Aujourd’hui',
      tagline: 'L’Expérience Nouvelle Génération',
      description: 'Transformez vos prospects en clients fidèles grâce à un système tout-en-un.',
      contentJson: {
        badge: '✨ Nouveau • Solution Syncrolum',
        ctaPrimaryText: 'Démarrer Maintenant',
        ctaPrimaryUrl: '#form',
        ctaSecondaryText: 'En savoir plus',
        ctaSecondaryUrl: '#features',
      },
    },
  },
  {
    type: 'features',
    title: 'Grille Fonctionnalités',
    category: 'SECTIONS',
    icon: 'Grid',
    description: 'Présentation claire en 3 colonnes de vos bénéfices clés.',
    defaultData: {
      type: 'features',
      title: 'Pourquoi Choisir Notre Solution',
      tagline: 'Vos Avantages Compétitifs',
      description:
        'Des fonctionnalités pensées pour maximiser votre conversion et simplifier votre gestion.',
      contentJson: {
        items: [
          {
            title: 'Automatisation 24/7',
            desc: 'Vos processus tournent en continu sans intervention manuelle.',
          },
          {
            title: 'Paiements Instantanés',
            desc: 'Support natif de Wave, Orange Money et Cartes.',
          },
          {
            title: 'Simplicité Absolue',
            desc: 'Interface fluide et intuitive pensée pour mobile et ordinateur.',
          },
        ],
      },
    },
  },
  {
    type: 'vsl',
    title: 'Vidéo Explicative (VSL)',
    category: 'SECTIONS',
    icon: 'Video',
    description: 'Cadre vidéo optimisé pour les tunnels de vente et présentations.',
    defaultData: {
      type: 'vsl',
      title: 'Découvrez la Démonstration Complète',
      tagline: 'Présentation Vidéo (3 min)',
      description:
        'Regardez comment notre méthodologie transforme vos résultats en quelques minutes.',
      contentJson: {
        duration: '3:45',
        videoPlaceholder: 'Démonstration interactive',
      },
    },
  },
  {
    type: 'testimonials',
    title: 'Témoignages Clients',
    category: 'SECTIONS',
    icon: 'MessageSquare',
    description: 'Preuve sociale avec 3 avis notés 5 étoiles et photos de profil.',
    defaultData: {
      type: 'testimonials',
      title: 'Ce Que Disent Nos Membres',
      tagline: 'Plus de 1 200 avis vérifiés',
      description: 'Leurs retours d’expérience authentiques après adoption de notre solution.',
      contentJson: {
        items: [
          {
            author: 'Awa Koné',
            role: 'Directrice Réseau • Abidjan',
            quote: 'Un gain de temps phénoménal et un taux de conversion multiplié par deux !',
            rating: 5,
          },
          {
            author: 'Ibrahima Cissé',
            role: 'Consultant B2B • Dakar',
            quote:
              'La fluidité des paiements et de la capture de leads est tout simplement exemplaire.',
            rating: 5,
          },
        ],
      },
    },
  },
  {
    type: 'pricing',
    title: 'Tableau de Tarifs',
    category: 'SECTIONS',
    icon: 'DollarSign',
    description: 'Grilles de prix comparatives avec formule recommandée.',
    defaultData: {
      type: 'pricing',
      title: 'Des Tarifs Clairs et Accessibles',
      tagline: 'Sans engagement',
      contentJson: {
        tiers: [
          {
            name: 'Formule Démarrage',
            price: '15 000 XOF',
            period: '/mois',
            features: ['Accès complet', 'Support standard', '1 domaine'],
            highlighted: false,
            ctaText: 'Commencer',
          },
          {
            name: 'Formule Croissance',
            price: '35 000 XOF',
            period: '/mois',
            features: ['Tout Démarrage', 'Automatisations illimitées', 'Support prioritaire 24/7'],
            highlighted: true,
            ctaText: 'Choisir la Formule Pro',
          },
        ],
      },
    },
  },
  {
    type: 'faq',
    title: 'Foire Aux Questions',
    category: 'SECTIONS',
    icon: 'HelpCircle',
    description: 'Accordéon de questions fréquentes dépliables pour lever les freins.',
    defaultData: {
      type: 'faq',
      title: 'Questions Fréquentes',
      tagline: 'Tout ce que vous devez savoir',
      contentJson: {
        items: [
          {
            question: 'Comment activer mon accès ?',
            answer:
              'Dès validation de votre commande, vous recevez un email contenant vos identifiants sécurisés.',
          },
          {
            question: 'Puis-je changer d’offre plus tard ?',
            answer:
              'Oui, vous pouvez ajuster ou résilier votre formule à tout moment depuis votre espace.',
          },
          {
            question: 'Quels paiements acceptez-vous ?',
            answer: 'Wave, Orange Money, MTN MoMo ainsi que les cartes Visa et Mastercard.',
          },
        ],
      },
    },
  },
  {
    type: 'lead_form',
    title: 'Formulaire de Capture',
    category: 'SECTIONS',
    icon: 'CheckSquare',
    description: 'Formulaire de contact ou capture de prospect avec validation instantanée.',
    defaultData: {
      type: 'lead_form',
      title: 'Recevez Votre Bilan Gratuit',
      description: 'Laissez vos coordonnées pour être recontacté sous 24h par notre équipe.',
      contentJson: {
        submitText: 'Valider ma demande',
        fields: [
          { name: 'name', label: 'Nom complet', type: 'text', required: true },
          { name: 'phone', label: 'Numéro WhatsApp', type: 'tel', required: true },
          { name: 'email', label: 'Adresse email', type: 'email', required: true },
        ],
      },
    },
  },
  {
    type: 'cta',
    title: 'Bannière d’Appel à l’Action',
    category: 'SECTIONS',
    icon: 'Megaphone',
    description: 'Bannière finale pour inciter à la conversion immédiate.',
    defaultData: {
      type: 'cta',
      title: 'Prêt à Passer au Niveau Supérieur ?',
      description: 'Rejoignez-nous dès maintenant et commencez à obtenir des résultats concrets.',
      contentJson: {
        buttonText: 'Réserver Mon Entretien',
        buttonUrl: '#contact',
      },
    },
  },

  // ─── ÉLÉMENTS INDIVIDUELS ───────────────────────────────────────────────
  {
    type: 'kpi_grid',
    title: 'Bloc Carte KPI',
    category: 'ELEMENTS',
    icon: 'TrendingUp',
    description: 'Chiffre clé avec libellé et indicateur de progression vert.',
    defaultData: {
      type: 'kpi_grid',
      title: 'Indicateurs Clés',
      contentJson: {
        metrics: [
          { label: 'Taux de Satisfaction', value: '98,7 %', delta: '+2.4 %', isPositive: true },
          { label: 'Clients Actifs', value: '2 450+', delta: '+15 %', isPositive: true },
        ],
      },
    },
  },
  {
    type: 'custom_html',
    title: 'Bloc HTML / Texte Libre',
    category: 'ELEMENTS',
    icon: 'Code',
    description: 'Contenu sur-mesure pour intégrer du texte enrichi ou des balises tierces.',
    defaultData: {
      type: 'custom_html',
      title: 'Bloc Personnalisé',
      description: 'Insérez ici votre code HTML ou paragraphe personnalisé.',
      contentJson: {
        html: '<div style="padding: 1.5rem; text-align: center; color: #64748b;">Contenu HTML personnalisé</div>',
      },
    },
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Fonctions utilitaires immutables de manipulation de sections
// ─────────────────────────────────────────────────────────────────────────────

export function createSectionFromTemplate(template: BlockTemplate): SectionBlock {
  const uniqueId = `${template.type}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  return {
    id: uniqueId,
    type: template.defaultData.type,
    title: template.defaultData.title,
    tagline: template.defaultData.tagline,
    description: template.defaultData.description,
    contentJson: JSON.parse(JSON.stringify(template.defaultData.contentJson || {})),
    style: template.defaultData.style
      ? JSON.parse(JSON.stringify(template.defaultData.style))
      : undefined,
  };
}

export function insertSection(
  sections: SectionBlock[],
  newSection: SectionBlock,
  targetIndex?: number,
): SectionBlock[] {
  const copy = [...sections];
  const idx =
    targetIndex !== undefined && targetIndex >= 0 && targetIndex <= copy.length
      ? targetIndex
      : copy.length;
  copy.splice(idx, 0, newSection);
  return copy;
}

export function moveSection(
  sections: SectionBlock[],
  fromIndex: number,
  toIndex: number,
): SectionBlock[] {
  if (fromIndex < 0 || fromIndex >= sections.length || toIndex < 0 || toIndex >= sections.length) {
    return sections;
  }
  const copy = [...sections];
  const [removed] = copy.splice(fromIndex, 1);
  if (removed) {
    copy.splice(toIndex, 0, removed);
  }
  return copy;
}

export function duplicateSection(sections: SectionBlock[], sectionId: string): SectionBlock[] {
  const index = sections.findIndex((s) => s.id === sectionId);
  if (index === -1) return sections;
  const target = sections[index];
  if (!target) return sections;

  const duplicated: SectionBlock = {
    ...JSON.parse(JSON.stringify(target)),
    id: `${target.type}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    title: target.title ? `${target.title} (Copie)` : undefined,
  };

  const copy = [...sections];
  copy.splice(index + 1, 0, duplicated);
  return copy;
}

export function deleteSection(sections: SectionBlock[], sectionId: string): SectionBlock[] {
  return sections.filter((s) => s.id !== sectionId);
}

export function updateSection(
  sections: SectionBlock[],
  sectionId: string,
  updates: Partial<SectionBlock>,
): SectionBlock[] {
  return sections.map((s) => {
    if (s.id !== sectionId) return s;
    return {
      ...s,
      ...updates,
      contentJson: updates.contentJson
        ? { ...s.contentJson, ...updates.contentJson }
        : s.contentJson,
      style: updates.style ? { ...s.style, ...updates.style } : s.style,
    };
  });
}
