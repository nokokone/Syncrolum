/* eslint-disable @typescript-eslint/no-explicit-any */
// ══════════════════════════════════════════════════════════════════════════════
// 6 Recettes de Workflows Prêtes à l'Emploi pour Syncrolum (MLM & CRM)
// ══════════════════════════════════════════════════════════════════════════════

export interface WorkflowNode {
  id: string;
  type:
    | 'TRIGGER'
    | 'SEND_EMAIL'
    | 'SEND_SMS_WHATSAPP'
    | 'ADD_TAG'
    | 'REMOVE_TAG'
    | 'UPDATE_CONTACT'
    | 'ASSIGN_USER'
    | 'TOGGLE_DND'
    | 'CALL_AI_AGENT'
    | 'CREATE_TASK'
    | 'CREATE_DEAL'
    | 'WAIT'
    | 'CONDITION'
    | 'GO_TO'
    | 'END';
  label: string;
  config: Record<string, any>;
  position?: { x: number; y: number };
}

export type WorkflowNodeType = WorkflowNode['type'];

export type WorkflowTrigger = {
  id: string;
  type: string;
  label: string;
  config: Record<string, any>;
};

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string; // ex: 'yes', 'no', 'event', 'timeout', etc.
  label?: string;
}

export interface WorkflowGraph {
  triggers: Array<{
    id: string;
    type: string;
    label: string;
    config: Record<string, any>;
  }>;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface AutomationRecipe {
  key: string;
  name: string;
  description: string;
  category: 'VENTES' | 'RELANCE' | 'MLM' | 'SUPPORT' | 'RENDEZ_VOUS';
  badge: string;
  icon: string;
  graph: WorkflowGraph;
}

export const AUTOMATION_RECIPES: AutomationRecipe[] = [
  // 1. Séquence Email Drip
  {
    key: 'email-drip-sequence',
    name: 'Séquence Email Drip & Relance Intelligente',
    description:
      'Envoi d’un premier email de bienvenue, attente d’ouverture pendant 24h, et relance dynamique selon le comportement du prospect.',
    category: 'VENTES',
    badge: 'Populaire',
    icon: 'Mail',
    graph: {
      triggers: [
        {
          id: 'trig_lead_form',
          type: 'FORM_SUBMITTED',
          label: 'Formulaire de Capture Soumis',
          config: { formId: 'any' },
        },
      ],
      nodes: [
        {
          id: 'step_welcome_email',
          type: 'SEND_EMAIL',
          label: 'Envoyer Email 1 : Cadeau & Présentation',
          config: {
            subject: 'Votre guide offert est à l’intérieur ! 🎁',
            body: '<p>Bonjour {{contact.firstName}},</p><p>Merci pour votre inscription ! Voici votre ressource exclusive.</p>',
            senderName: 'Équipe Syncrolum',
          },
        },
        {
          id: 'step_wait_open',
          type: 'WAIT',
          label: 'Attendre l’ouverture ou 24 Heures',
          config: {
            waitType: 'EMAIL_EVENT',
            event: 'OPENED',
            emailStepId: 'step_welcome_email',
            timeoutDuration: 24,
            timeoutUnit: 'HOURS',
            branchOnTimeout: true,
          },
        },
        {
          id: 'step_check_opened',
          type: 'CONDITION',
          label: 'L’email 1 a-t-il été ouvert ?',
          config: {
            rules: [{ field: 'lastEmailOpened', operator: 'EQUALS', value: 'true' }],
          },
        },
        {
          id: 'step_email_opened',
          type: 'SEND_EMAIL',
          label: 'Envoyer Email 2 : Étude de Cas & Valeur',
          config: {
            subject: 'Comment nos partenaires ont multiplié leurs résultats...',
            body: '<p>Bonjour {{contact.firstName}}, voici comment notre méthode transforme des carrières.</p>',
          },
        },
        {
          id: 'step_email_resend',
          type: 'SEND_EMAIL',
          label: 'Relance Email 1 : Avez-vous reçu le guide ?',
          config: {
            subject: 'Rappel : votre ressource est toujours disponible',
            body: '<p>Bonjour {{contact.firstName}}, au cas où vous l’auriez manqué, voici votre lien direct.</p>',
          },
        },
        {
          id: 'step_end',
          type: 'END',
          label: 'Fin de Séquence',
          config: {},
        },
      ],
      edges: [
        { id: 'e1', source: 'trig_lead_form', target: 'step_welcome_email' },
        { id: 'e2', source: 'step_welcome_email', target: 'step_wait_open' },
        { id: 'e3', source: 'step_wait_open', target: 'step_check_opened' },
        {
          id: 'e4',
          source: 'step_check_opened',
          target: 'step_email_opened',
          sourceHandle: 'yes',
          label: 'Oui',
        },
        {
          id: 'e5',
          source: 'step_check_opened',
          target: 'step_email_resend',
          sourceHandle: 'no',
          label: 'Non',
        },
        { id: 'e6', source: 'step_email_opened', target: 'step_end' },
        { id: 'e7', source: 'step_email_resend', target: 'step_end' },
      ],
    },
  },

  // 2. Confirmation RDV + Rappels Multicanaux
  {
    key: 'appointment-confirmation-reminders',
    name: 'Confirmation de Rendez-vous & Rappels H-24 / H-1',
    description:
      'Confirmation automatique par Email + notification WhatsApp 24h avant et 1h avant pour éliminer les no-shows.',
    category: 'RENDEZ_VOUS',
    badge: 'Essentiel',
    icon: 'Calendar',
    graph: {
      triggers: [
        {
          id: 'trig_booking_created',
          type: 'APPOINTMENT_BOOKED',
          label: 'Rendez-vous Calendrier Réservé',
          config: { calendarId: 'any' },
        },
      ],
      nodes: [
        {
          id: 'step_confirm_email',
          type: 'SEND_EMAIL',
          label: 'Email de Confirmation Instantanée',
          config: {
            subject: 'Confirmation de votre Rendez-vous : {{appointment.title}}',
            body: '<p>Bonjour {{contact.firstName}}, votre session est réservée pour le {{appointment.startTime}}.</p>',
          },
        },
        {
          id: 'step_wait_24h_before',
          type: 'WAIT',
          label: 'Attendre 24h avant le rendez-vous',
          config: {
            waitType: 'BEFORE_APPOINTMENT',
            duration: 24,
            unit: 'HOURS',
          },
        },
        {
          id: 'step_whatsapp_24h',
          type: 'SEND_SMS_WHATSAPP',
          label: 'Rappel WhatsApp (H-24)',
          config: {
            channel: 'WHATSAPP',
            message:
              'Bonjour {{contact.firstName}} ! Petit rappel de notre rendez-vous demain à {{appointment.startTime}}. À très vite !',
          },
        },
        {
          id: 'step_wait_1h_before',
          type: 'WAIT',
          label: 'Attendre 1h avant le rendez-vous',
          config: {
            waitType: 'BEFORE_APPOINTMENT',
            duration: 1,
            unit: 'HOURS',
          },
        },
        {
          id: 'step_whatsapp_1h',
          type: 'SEND_SMS_WHATSAPP',
          label: 'Lien de Visioconférence WhatsApp (H-1)',
          config: {
            channel: 'WHATSAPP',
            message:
              'Votre session démarre dans 1 heure ! Voici le lien direct pour nous rejoindre : {{appointment.meetingUrl}}',
          },
        },
        {
          id: 'step_end_rdv',
          type: 'END',
          label: 'Fin du Suivi RDV',
          config: {},
        },
      ],
      edges: [
        { id: 'erdv1', source: 'trig_booking_created', target: 'step_confirm_email' },
        { id: 'erdv2', source: 'step_confirm_email', target: 'step_wait_24h_before' },
        { id: 'erdv3', source: 'step_wait_24h_before', target: 'step_whatsapp_24h' },
        { id: 'erdv4', source: 'step_whatsapp_24h', target: 'step_wait_1h_before' },
        { id: 'erdv5', source: 'step_wait_1h_before', target: 'step_whatsapp_1h' },
        { id: 'erdv6', source: 'step_whatsapp_1h', target: 'step_end_rdv' },
      ],
    },
  },

  // 3. Fast 5 Lite (Relance Immédiate Lead Chaud)
  {
    key: 'fast-5-lite',
    name: 'Fast 5 Lite (Prise de Contact Éclair < 5 min)',
    description:
      'Dès qu’un lead est créé, envoie un SMS/WhatsApp personnalisé en moins de 60s et assigne une tâche prioritaire au commercial.',
    category: 'RELANCE',
    badge: 'Haute Conversion',
    icon: 'Zap',
    graph: {
      triggers: [
        {
          id: 'trig_new_contact',
          type: 'CONTACT_CREATED',
          label: 'Nouveau Contact Créé',
          config: {},
        },
      ],
      nodes: [
        {
          id: 'step_tag_hot_lead',
          type: 'ADD_TAG',
          label: 'Ajouter le Tag : Lead Chaud',
          config: { tag: 'Lead Chaud' },
        },
        {
          id: 'step_wait_2min',
          type: 'WAIT',
          label: 'Attendre 2 minutes (Délai naturel)',
          config: {
            waitType: 'DURATION',
            duration: 2,
            unit: 'MINUTES',
          },
        },
        {
          id: 'step_whatsapp_fast',
          type: 'SEND_SMS_WHATSAPP',
          label: 'WhatsApp de Bienvenue Automatique',
          config: {
            channel: 'WHATSAPP',
            message:
              'Bonjour {{contact.firstName}}, j’ai bien reçu votre demande d’information. Avez-vous 5 minutes pour en discuter ?',
          },
        },
        {
          id: 'step_create_call_task',
          type: 'CREATE_TASK',
          label: 'Créer Tâche : Premier Appel Téléphonique',
          config: {
            title: 'Appeler {{contact.firstName}} {{contact.lastName}} (Lead Chaud)',
            dueInHours: 1,
            priority: 'HIGH',
          },
        },
        {
          id: 'step_end_fast5',
          type: 'END',
          label: 'Fin du Fast 5',
          config: {},
        },
      ],
      edges: [
        { id: 'efast1', source: 'trig_new_contact', target: 'step_tag_hot_lead' },
        { id: 'efast2', source: 'step_tag_hot_lead', target: 'step_wait_2min' },
        { id: 'efast3', source: 'step_wait_2min', target: 'step_whatsapp_fast' },
        { id: 'efast4', source: 'step_whatsapp_fast', target: 'step_create_call_task' },
        { id: 'efast5', source: 'step_create_call_task', target: 'step_end_fast5' },
      ],
    },
  },

  // 4. Nurturing & Réactivation Long Terme
  {
    key: 'long-term-nurturing',
    name: 'Nurturing & Réactivation Long Terme',
    description:
      'Maintient le lien avec les prospects indécis grâce à des contenus réguliers sur 30 jours et vérifie leur réengagement.',
    category: 'VENTES',
    badge: 'Automatisé',
    icon: 'TrendingUp',
    graph: {
      triggers: [
        {
          id: 'trig_tag_hesitant',
          type: 'TAG_ADDED',
          label: 'Tag Ajouté : À Relancer Plus Tard',
          config: { tag: 'À Relancer Plus Tard' },
        },
      ],
      nodes: [
        {
          id: 'step_wait_7d',
          type: 'WAIT',
          label: 'Attendre 7 Jours',
          config: { waitType: 'DURATION', duration: 7, unit: 'DAYS' },
        },
        {
          id: 'step_email_value_1',
          type: 'SEND_EMAIL',
          label: 'Email Témoignage : L’histoire de Marie',
          config: {
            subject: 'Comment Marie est passée de 0 à ses premières commissions...',
            body: '<p>Bonjour {{contact.firstName}}, découvrez ce parcours inspirant.</p>',
          },
        },
        {
          id: 'step_wait_14d',
          type: 'WAIT',
          label: 'Attendre 14 Jours',
          config: { waitType: 'DURATION', duration: 14, unit: 'DAYS' },
        },
        {
          id: 'step_whatsapp_checkin',
          type: 'SEND_SMS_WHATSAPP',
          label: 'Message WhatsApp de Nouvelles',
          config: {
            channel: 'WHATSAPP',
            message:
              'Bonjour {{contact.firstName}} ! Je prenais des nouvelles de votre projet. Avez-vous pu avancer ?',
          },
        },
        {
          id: 'step_end_nurturing',
          type: 'END',
          label: 'Fin de Séquence Nurturing',
          config: {},
        },
      ],
      edges: [
        { id: 'enurt1', source: 'trig_tag_hesitant', target: 'step_wait_7d' },
        { id: 'enurt2', source: 'step_wait_7d', target: 'step_email_value_1' },
        { id: 'enurt3', source: 'step_email_value_1', target: 'step_wait_14d' },
        { id: 'enurt4', source: 'step_wait_14d', target: 'step_whatsapp_checkin' },
        { id: 'enurt5', source: 'step_whatsapp_checkin', target: 'step_end_nurturing' },
      ],
    },
  },

  // 5. Réponse Auto FAQ par Agent IA
  {
    key: 'ai-faq-auto-responder',
    name: 'Réponse Automatique FAQ avec Agent IA',
    description:
      'Délègue la réponse immédiate des messages entrants à l’Agent IA Closer Syncrolum avec passage de relais humain si besoin.',
    category: 'SUPPORT',
    badge: 'IA Intelligente',
    icon: 'Bot',
    graph: {
      triggers: [
        {
          id: 'trig_incoming_message',
          type: 'MESSAGE_RECEIVED',
          label: 'Nouveau Message Entrant (WhatsApp / Chat)',
          config: { channel: 'ANY' },
        },
      ],
      nodes: [
        {
          id: 'step_call_closer_ai',
          type: 'CALL_AI_AGENT',
          label: 'Appeler l’Agent IA Closer Syncrolum',
          config: {
            agentRole: 'CLOSER',
            fallbackEmail: 'support@syncrolum.com',
            autoReply: true,
          },
        },
        {
          id: 'step_end_ai_faq',
          type: 'END',
          label: 'Fin du Traitement IA',
          config: {},
        },
      ],
      edges: [
        { id: 'eai1', source: 'trig_incoming_message', target: 'step_call_closer_ai' },
        { id: 'eai2', source: 'step_call_closer_ai', target: 'step_end_ai_faq' },
      ],
    },
  },

  // 6. Onboarding Nouveau Filleul MLM (Plan 48h)
  {
    key: 'mlm-onboarding-plan48h',
    name: 'Onboarding Nouveau Filleul MLM (Plan 48h)',
    description:
      'Guide pas à pas les nouveaux membres de votre réseau : attribution du tag Filleul, accès à l’académie et validation des 3 premières étapes de duplication.',
    category: 'MLM',
    badge: 'Spécial MLM',
    icon: 'Users',
    graph: {
      triggers: [
        {
          id: 'trig_filleul_registered',
          type: 'ORDER_PAID',
          label: 'Pack Leader Commandé & Validé',
          config: { productType: 'STARTER_PACK' },
        },
      ],
      nodes: [
        {
          id: 'step_set_filleul_role',
          type: 'UPDATE_CONTACT',
          label: 'Passer le Statut en Filleul Actif',
          config: { mlmRole: 'FILLEUL', stage: 'ONBOARDING' },
        },
        {
          id: 'step_add_plan48h_tag',
          type: 'ADD_TAG',
          label: 'Ajouter le Tag : Plan 48h En Cours',
          config: { tag: 'Plan 48h En Cours' },
        },
        {
          id: 'step_welcome_pack_email',
          type: 'SEND_EMAIL',
          label: 'Email d’Accueil : Vos Accès et Mission 1',
          config: {
            subject: 'Bienvenue dans l’équipe ! Voici votre Plan d’Action 48h 🚀',
            body: '<p>Félicitations {{contact.firstName}} ! Votre pack est validé. Connectez-vous dès maintenant à votre espace pour démarrer la mission 1.</p>',
          },
        },
        {
          id: 'step_wait_24h_mlm',
          type: 'WAIT',
          label: 'Attendre 24 Heures',
          config: { waitType: 'DURATION', duration: 24, unit: 'HOURS' },
        },
        {
          id: 'step_whatsapp_sponsor_check',
          type: 'SEND_SMS_WHATSAPP',
          label: 'Check-in WhatsApp de Parrainage',
          config: {
            channel: 'WHATSAPP',
            message:
              'Salut {{contact.firstName}} ! C’est ton parrain. As-tu pu finaliser ta liste de 20 contacts prioritaires ? Je suis dispo pour caler nos 3 premiers appels !',
          },
        },
        {
          id: 'step_end_mlm',
          type: 'END',
          label: 'Fin du Plan 48h',
          config: {},
        },
      ],
      edges: [
        { id: 'emlm1', source: 'trig_filleul_registered', target: 'step_set_filleul_role' },
        { id: 'emlm2', source: 'step_set_filleul_role', target: 'step_add_plan48h_tag' },
        { id: 'emlm3', source: 'step_add_plan48h_tag', target: 'step_welcome_pack_email' },
        { id: 'emlm4', source: 'step_welcome_pack_email', target: 'step_wait_24h_mlm' },
        { id: 'emlm5', source: 'step_wait_24h_mlm', target: 'step_whatsapp_sponsor_check' },
        { id: 'emlm6', source: 'step_whatsapp_sponsor_check', target: 'step_end_mlm' },
      ],
    },
  },
];
