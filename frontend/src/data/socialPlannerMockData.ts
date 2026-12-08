// src/data/socialPlannerMockData.ts
import {
  ScheduledSocialPost,
  TrackedTopic,
  TrendingItem,
  AlertRuleConfig,
} from '@/types/socialPlanner';

export const INITIAL_SOCIAL_POSTS: ScheduledSocialPost[] = [
  {
    id: 'PUB-2026-1128',
    slotLabel: '#1',
    dateText: 'Demain · Sam. 28 Nov. 2026',
    timeText: '09:30',
    timezone: 'GMT+0',
    channels: ['FB', 'IG', 'TH'],
    status: 'Programmé',
    ownerName: 'Koné Noko',
    ownerRole: 'Admin',
    title: 'Ouverture des créneaux de consultation & bilan — Décembre',
    excerpt:
      'Planifiez vos rendez-vous et votre suivi client avant la fin d’année. Équipe disponible en ligne et sur site.',
    mediaSummary: '1 visuel HD (1080x1350)',
    linkedCampaign: 'Campagne Email #46',
  },
  {
    id: 'PUB-2026-1129',
    slotLabel: '#2',
    dateText: 'Dimanche 29 Nov. 2026',
    timeText: '18:00',
    timezone: 'GMT+0',
    channels: ['FB', 'IG', 'TH'],
    status: 'Programmé',
    ownerName: 'Équipe Éditoriale',
    ownerRole: 'Publication',
    title: 'Préparer la semaine : 3 habitudes clés pour garder le rythme',
    excerpt:
      'Organisation prioritaire, suivi des demandes entrantes et rappel automatique aux clients avant lundi.',
    mediaSummary: 'Infographie 1:1 (1080x1080)',
    linkedCampaign: 'Séquence Nurturing',
  },
  {
    id: 'PUB-2026-1202',
    slotLabel: '#3',
    dateText: 'Mercredi 02 Déc. 2026',
    timeText: '11:00',
    timezone: 'GMT+0',
    channels: ['IG', 'TT', 'LI'],
    status: 'Programmé',
    ownerName: 'Dr. Patrice Bédié',
    ownerRole: 'Expert',
    title: 'Capsule pratique : répondre aux objections fréquentes sans perdre le lien',
    excerpt:
      'Cadre clair en 3 étapes pour qualifier un besoin, rassurer sur le budget et fixer la prochaine étape.',
    mediaSummary: 'Vidéo verticale 9:16 (0:45)',
  },
  {
    id: 'PUB-2026-1204',
    slotLabel: '#4',
    dateText: 'Vendredi 04 Déc. 2026',
    timeText: '10:00',
    timezone: 'GMT+0',
    channels: ['LI', 'GBP', 'FB'],
    status: 'En attente',
    ownerName: 'Service Client',
    ownerRole: 'Validation',
    title: 'Horaires d’ouverture et permanence des services — Période de fêtes',
    excerpt:
      'Mise à jour officielle de la fiche établissement Google Business, LinkedIn et page locale.',
    mediaSummary: 'Fiche locale + visuel',
  },
  {
    id: 'PUB-DRAFT-12',
    slotLabel: '#B1',
    dateText: 'Non planifié',
    timeText: 'BROUILLON',
    timezone: 'GMT+0',
    channels: ['LI', 'X'],
    status: 'Brouillon',
    ownerName: 'Koné Noko',
    ownerRole: 'Brouillon',
    title: 'Retour d’expérience : automatiser le suivi client tout en gardant l’humain',
    excerpt:
      'Comment combiner emails, rappels automatisés et réponses personnalisées pour augmenter la rétention.',
    mediaSummary: 'Article + visuel',
  },
];

export const INITIAL_TRACKED_TOPICS: TrackedTopic[] = [
  {
    id: 'top-1',
    keyword: 'Service client & automatisation',
    networks: ['LI', 'FB', 'IG', 'X', 'TT'],
    createdBy: 'Koné Noko',
    createdDate: '27 Nov. 2026',
    trendScore: '+34% mentions',
  },
  {
    id: 'top-2',
    keyword: 'Prise de rendez-vous en ligne',
    networks: ['GBP', 'FB', 'IG'],
    createdBy: 'Équipe Éditoriale',
    createdDate: '25 Nov. 2026',
    trendScore: '+19% recherches',
  },
];

export const TRENDING_ITEMS_DATA: TrendingItem[] = [
  {
    id: 'tr-1',
    topic: 'Automatisation relation client',
    source: 'Google Trends',
    volumeLabel: '25.8K recherches',
  },
  {
    id: 'tr-2',
    topic: 'Expérience client & fidélisation',
    source: 'LinkedIn & Web',
    volumeLabel: '20K discussions',
  },
  {
    id: 'tr-3',
    topic: 'Réservation mobile & paiement direct',
    source: 'Social & Recherche',
    volumeLabel: '18.4K signaux',
  },
  {
    id: 'tr-4',
    topic: 'Conseils pratiques & prévention',
    source: 'Vidéo & Social',
    volumeLabel: '14.2K vues',
  },
];

export const INITIAL_ALERT_RULES: AlertRuleConfig[] = [
  {
    id: 'alert-1',
    name: 'Pic de mentions ou baisse de sentiment',
    watchedMetricsLabel: '2 métriques surveillées (Mentions & Sentiment)',
    sensitivity: 'balanced',
    frequency: 'Daily',
    recipients: 'direction@sous-compte.local, equipe-marketing@sous-compte.local',
    previewHeadline: '1 pic détecté sur « Relation client & avis »',
    previewMetricValue: '269 mentions suivies',
    previewDelta: '+28% vs les 7 jours précédents',
    previewDriver: 'LinkedIn a généré +62% de l’évolution',
    previewQuote:
      '« Les retours clients rapides et la confirmation claire des rendez-vous font toute la différence au quotidien. »',
    active: true,
  },
  {
    id: 'alert-2',
    name: 'Hausse rapide d’engagement sur une publication',
    watchedMetricsLabel: 'Taux d’engagement & clics vers lien',
    sensitivity: 'major',
    frequency: 'Weekly',
    recipients: 'kone.noko@sous-compte.local',
    previewHeadline: 'Pic d’engagement détecté sur un post programmé',
    previewMetricValue: '4,8 % d’engagement moyen',
    previewDelta: '+15,8% de portée consolidée',
    previewDriver: 'Facebook & Instagram ont généré +54% des clics',
    previewQuote:
      '« Publication bien relayée avec un appel à l’action clair vers la prise de rendez-vous. »',
    active: true,
  },
];
