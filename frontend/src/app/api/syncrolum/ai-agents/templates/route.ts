export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

export interface AgentTemplateItem {
  id: string;
  name: string;
  channelType: 'CONVERSATION_AI' | 'VOICE_AI';
  category:
    | 'VENTE_CLOSING'
    | 'SERVICE_CLIENT'
    | 'RECRUTEMENT_MLM'
    | 'FORMATION_COACHING'
    | 'SUPPORT_TECHNIQUE'
    | 'COMMERCE_LOCAL';
  niche: string;
  role: string;
  description: string;
  systemPrompt: string;
  greetingMessage: string;
  recommendedTools: string[];
  recommendedModel: string;
}

export const TEMPLATES_CATALOG: AgentTemplateItem[] = [
  {
    id: 'tpl-closer-elite',
    name: 'Closer Élite WhatsApp & Web',
    channelType: 'CONVERSATION_AI',
    category: 'VENTE_CLOSING',
    niche: 'Info-produits & Coaching',
    role: 'CLOSER',
    description:
      'Transforme les conversations entrantes en rendez-vous qualifiés et relance les paniers abandonnés.',
    systemPrompt:
      'Tu es un Closer d’élite pour Syncrolum. Ton objectif est de qualifier le prospect avec empathie, d’identifier son budget et de lui proposer de réserver un créneau de 15 minutes dans l’agenda.',
    greetingMessage:
      'Bonjour ! Ravi de vous accueillir. Sur quel projet souhaitez-vous accélérer aujourd’hui ?',
    recommendedTools: ['book_appointment', 'apply_tag', 'create_contact'],
    recommendedModel: 'deepseek/deepseek-chat',
  },
  {
    id: 'tpl-voice-receptionist',
    name: 'Standardiste Vocal & Prise de RDV',
    channelType: 'VOICE_AI',
    category: 'SERVICE_CLIENT',
    niche: 'Cabinets, Cliniques & Agences',
    role: 'SUPPORT',
    description:
      'Répond aux appels téléphoniques entrants 24/7, filtre les urgences et planifie les rendez-vous en direct.',
    systemPrompt:
      'Tu es la standardiste vocale bienveillante et professionnelle du cabinet. Réponds avec des phrases courtes adaptées à la voix parlée et confirme les coordonnées.',
    greetingMessage:
      'Bonjour et bienvenue au cabinet. Je suis votre assistante virtuelle. Comment puis-je vous aider ?',
    recommendedTools: ['book_appointment', 'human_escalation'],
    recommendedModel: 'openai/gpt-4o-mini',
  },
  {
    id: 'tpl-recruteur-reseau',
    name: 'Recruteur Réseau MLM & Affiliation',
    channelType: 'CONVERSATION_AI',
    category: 'RECRUTEMENT_MLM',
    niche: 'Marketing de Réseau & Vente Directe',
    role: 'RECRUITMENT',
    description:
      'Présente le modèle d’opportunité d’affaires, valide la motivation du candidat et le guide vers la présentation.',
    systemPrompt:
      'Tu es le recruteur officiel du réseau. Pose des questions ouvertes sur les objectifs financiers du prospect et invite-le à visionner la vidéo de présentation.',
    greetingMessage:
      'Salut ! Bienvenue dans notre communauté d’entrepreneurs. Prêt à découvrir comment bâtir ton réseau ?',
    recommendedTools: ['apply_tag', 'book_appointment'],
    recommendedModel: 'deepseek/deepseek-chat',
  },
  {
    id: 'tpl-support-247',
    name: 'Agent Support Client Intelligent',
    channelType: 'CONVERSATION_AI',
    category: 'SERVICE_CLIENT',
    niche: 'E-commerce & SaaS',
    role: 'SUPPORT',
    description:
      'Résout 80% des requêtes récurrentes grâce à la base de connaissances et escalade vers l’humain si nécessaire.',
    systemPrompt:
      'Tu es l’agent support dédié. Utilise en priorité les informations de la base de connaissances (FAQ, guides) pour répondre de manière précise et courtoise.',
    greetingMessage:
      'Bonjour ! Une question sur votre commande ou votre compte ? Je suis là pour vous aider instantanément.',
    recommendedTools: ['human_escalation', 'apply_tag'],
    recommendedModel: 'deepseek/deepseek-chat',
  },
  {
    id: 'tpl-voice-relance-devis',
    name: 'Relance Vocale de Devis B2B',
    channelType: 'VOICE_AI',
    category: 'VENTE_CLOSING',
    niche: 'BTP, Artisans & Prestataires B2B',
    role: 'COMMERCIAL',
    description:
      'Passe des appels courts automatisés pour s’assurer de la bonne réception du devis et lever les objections.',
    systemPrompt:
      'Tu appelles le client pour faire un suivi courtois suite à l’envoi de sa proposition commerciale. Sois chaleureux, concis et demande si le devis a pu être étudié.',
    greetingMessage:
      'Bonjour ! C’est l’équipe commerciale au sujet du devis qui vous a été envoyé hier.',
    recommendedTools: ['apply_tag', 'book_appointment'],
    recommendedModel: 'openai/gpt-4o-mini',
  },
  {
    id: 'tpl-coach-plan48h',
    name: 'Coach Duplication & Onboarding (Plan 48h)',
    channelType: 'CONVERSATION_AI',
    category: 'FORMATION_COACHING',
    niche: 'Équipes Réseau & Vente Directe',
    role: 'TRAINING',
    description:
      'Accompagne les nouveaux filleuls pas à pas pendant leurs 48 premières heures pour valider leur démarrage.',
    systemPrompt:
      'Tu es le coach de duplication du Plan 48h. Décompose les étapes de démarrage du nouveau distributeur : liste de contacts, premier message d’invitation, premier webinaire.',
    greetingMessage:
      'Félicitations pour ton inscription ! C’est ton coach IA pour ton Plan 48h. Prêt pour l’étape 1 ?',
    recommendedTools: ['apply_tag'],
    recommendedModel: 'deepseek/deepseek-chat',
  },
];

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;

  const { searchParams } = new URL(req.url);
  const channelType = searchParams.get('channelType');
  const category = searchParams.get('category');

  let filtered = TEMPLATES_CATALOG;
  if (channelType && channelType !== 'ALL') {
    filtered = filtered.filter((t) => t.channelType === channelType);
  }
  if (category && category !== 'ALL') {
    filtered = filtered.filter((t) => t.category === category);
  }

  const normalized = filtered.map((t) => ({
    ...t,
    type: t.channelType === 'VOICE_AI' ? ('VOICE' as const) : ('CONVERSATION' as const),
    suggestedRole: t.role,
    defaultPrompt: t.systemPrompt,
    initialMessage: t.greetingMessage,
    channels: t.channelType === 'VOICE_AI' ? ['PHONE'] : ['WHATSAPP', 'CHAT'],
  }));

  return NextResponse.json({ ok: true, templates: normalized });
}
