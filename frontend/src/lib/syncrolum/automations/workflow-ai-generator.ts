import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import type { WorkflowGraph } from './recipes';

const workflowGraphSchema = z.object({
  name: z.string().default('Workflow Généré par IA'),
  description: z.string().default(''),
  graph: z.object({
    triggers: z.array(
      z.object({
        id: z.string(),
        type: z.string(),
        label: z.string(),
        config: z.record(z.string(), z.any()).default({}),
      }),
    ),
    nodes: z.array(
      z.object({
        id: z.string(),
        type: z.string(),
        label: z.string(),
        config: z.record(z.string(), z.any()).default({}),
      }),
    ),
    edges: z.array(
      z.object({
        id: z.string(),
        source: z.string(),
        target: z.string(),
        sourceHandle: z.string().optional(),
        label: z.string().optional(),
      }),
    ),
  }),
});

export class WorkflowAiGenerator {
  /**
   * Génère ou modifie un graphe de workflow complet à partir d'une consigne utilisateur.
   */
  static async generateWorkflowFromPrompt(
    prompt: string,
    existingGraph?: WorkflowGraph,
  ): Promise<{ name: string; description: string; graph: WorkflowGraph }> {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENAI_API_KEY || '';

    const systemPrompt = `Tu es l'architecte expert des automatisations et workflows CRM/MLM de Syncrolum (niveau GoHighLevel).
À partir de la consigne de l'utilisateur, construis un graphe de workflow structuré au format JSON strict.

Types de déclencheurs autorisés :
- CONTACT_CREATED (Nouveau contact créé)
- CONTACT_UPDATED (Contact modifié)
- TAG_ADDED (Tag ajouté)
- TAG_REMOVED (Tag retiré)
- APPOINTMENT_BOOKED (Rendez-vous réservé)
- FORM_SUBMITTED (Formulaire soumis)
- ORDER_PAID (Commande payée / Pack Leader)
- MESSAGE_RECEIVED (Message entrant WhatsApp/Chat)

Types de nœuds d'action autorisés :
- SEND_EMAIL (config: { subject, body, senderName })
- SEND_SMS_WHATSAPP (config: { channel: 'WHATSAPP' | 'SMS', message })
- ADD_TAG (config: { tag })
- REMOVE_TAG (config: { tag })
- UPDATE_CONTACT (config: { stage, mlmRole })
- ASSIGN_USER (config: { userId })
- TOGGLE_DND (config: { enabled })
- CREATE_TASK (config: { title, priority, dueInHours })
- CALL_AI_AGENT (config: { agentRole, fallbackEmail })
- WAIT (config: { waitType: 'DURATION' | 'EMAIL_EVENT', duration, unit: 'MINUTES' | 'HOURS' | 'DAYS' })
- CONDITION (config: { rules: [{ field, operator, value }] })
- GO_TO (config: { targetNodeId })
- END (config: {})

RÈGLES DE VALIDITÉ :
1. Le premier nœud doit être relié au trigger principal.
2. Chaque étape doit être chaînée avec une arête dans "edges".
3. Les nœuds CONDITION doivent avoir deux arêtes sortantes : une avec sourceHandle: 'yes' (Oui) et une avec sourceHandle: 'no' (Non).
4. Le workflow doit se terminer par un ou plusieurs nœuds END.
5. Tout le texte (labels, sujets, messages) doit être rédigé en français naturel et professionnel.

Réponds EXCLUSIVEMENT avec un JSON valide sous la forme :
{
  "name": "Titre explicite du workflow",
  "description": "Courte synthèse de ce que fait l'automatisation",
  "graph": {
    "triggers": [{ "id": "trig_1", "type": "...", "label": "...", "config": {} }],
    "nodes": [{ "id": "node_1", "type": "...", "label": "...", "config": {} }],
    "edges": [{ "id": "e_1", "source": "trig_1", "target": "node_1" }]
  }
}`;

    if (apiKey && apiKey !== 'mock_gemini_key') {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const userMessage = existingGraph
          ? `Graphe existant : ${JSON.stringify(existingGraph)}\n\nConsigne de modification : ${prompt}`
          : `Consigne : ${prompt}`;

        const response = await ai.models.generateContent({
          model: 'gemini-1.5-flash',
          contents: `${systemPrompt}\n\n${userMessage}`,
          config: {
            responseMimeType: 'application/json',
          },
        });

        const text = response.text?.trim() || '{}';
        const parsedJson = JSON.parse(text);
        const validated = workflowGraphSchema.safeParse(parsedJson);

        if (validated.success) {
          return validated.data as unknown as {
            name: string;
            description: string;
            graph: WorkflowGraph;
          };
        }
      } catch (err) {
        console.warn('[WorkflowAiGenerator] Erreur LLM, utilisation du fallback expert:', err);
      }
    }

    // Fallback expert déterministe (hors ligne ou sans clé)
    return this.generateDeterministicFallback(prompt);
  }

  /**
   * Moteur de fallback déterministe en français selon les mots-clés du prompt.
   */
  private static generateDeterministicFallback(prompt: string): {
    name: string;
    description: string;
    graph: WorkflowGraph;
  } {
    const p = prompt.toLowerCase();

    // Cas Rendez-vous
    if (p.includes('rdv') || p.includes('rendez-vous') || p.includes('calendrier')) {
      return {
        name: 'Suivi & Rappels de Rendez-vous Automatisés',
        description:
          'Confirmation immédiate et rappels multicanaux H-24 et H-1 pour vos consultations.',
        graph: {
          triggers: [
            {
              id: 'trig_booking',
              type: 'APPOINTMENT_BOOKED',
              label: 'Nouveau Rendez-vous Réservé',
              config: {},
            },
          ],
          nodes: [
            {
              id: 'node_confirm_email',
              type: 'SEND_EMAIL',
              label: 'Email de Confirmation Instantanée',
              config: {
                subject: 'Confirmation de votre Rendez-vous',
                body: '<p>Bonjour {{contact.firstName}}, votre rendez-vous est bien confirmé.</p>',
              },
            },
            {
              id: 'node_wait_24h',
              type: 'WAIT',
              label: 'Attendre 24h avant le rendez-vous',
              config: { waitType: 'DURATION', duration: 24, unit: 'HOURS' },
            },
            {
              id: 'node_whatsapp_remind',
              type: 'SEND_SMS_WHATSAPP',
              label: 'Rappel WhatsApp (H-24)',
              config: {
                channel: 'WHATSAPP',
                message: 'Bonjour {{contact.firstName}}, n’oubliez pas notre session demain !',
              },
            },
            {
              id: 'node_end',
              type: 'END',
              label: 'Fin du Suivi RDV',
              config: {},
            },
          ],
          edges: [
            { id: 'e1', source: 'trig_booking', target: 'node_confirm_email' },
            { id: 'e2', source: 'node_confirm_email', target: 'node_wait_24h' },
            { id: 'e3', source: 'node_wait_24h', target: 'node_whatsapp_remind' },
            { id: 'e4', source: 'node_whatsapp_remind', target: 'node_end' },
          ],
        },
      };
    }

    // Cas MLM / Parrainage
    if (p.includes('mlm') || p.includes('filleul') || p.includes('pack') || p.includes('réseau')) {
      return {
        name: 'Parcours d’Onboarding MLM & Plan 48h',
        description:
          'Attribution du statut Filleul, envoi du plan d’action et accompagnement par le parrain.',
        graph: {
          triggers: [
            {
              id: 'trig_order',
              type: 'ORDER_PAID',
              label: 'Pack Leader Commandé',
              config: {},
            },
          ],
          nodes: [
            {
              id: 'node_tag_filleul',
              type: 'ADD_TAG',
              label: 'Attribuer le Tag : Nouveau Filleul',
              config: { tag: 'Nouveau Filleul' },
            },
            {
              id: 'node_welcome_email',
              type: 'SEND_EMAIL',
              label: 'Email de Bienvenue dans l’Équipe',
              config: {
                subject: 'Bienvenue dans notre réseau ! Voici votre plan 48h 🚀',
                body: '<p>Félicitations {{contact.firstName}}, démarrez l’étape 1 dès aujourd’hui !</p>',
              },
            },
            {
              id: 'node_wait_1d',
              type: 'WAIT',
              label: 'Attendre 24 Heures',
              config: { waitType: 'DURATION', duration: 1, unit: 'DAYS' },
            },
            {
              id: 'node_checkin_whatsapp',
              type: 'SEND_SMS_WHATSAPP',
              label: 'Check-in WhatsApp Parrain',
              config: {
                channel: 'WHATSAPP',
                message: 'Salut {{contact.firstName}} ! As-tu des questions sur ton démarrage ?',
              },
            },
            {
              id: 'node_end',
              type: 'END',
              label: 'Fin de Séquence MLM',
              config: {},
            },
          ],
          edges: [
            { id: 'em1', source: 'trig_order', target: 'node_tag_filleul' },
            { id: 'em2', source: 'node_tag_filleul', target: 'node_welcome_email' },
            { id: 'em3', source: 'node_welcome_email', target: 'node_wait_1d' },
            { id: 'em4', source: 'node_wait_1d', target: 'node_checkin_whatsapp' },
            { id: 'em5', source: 'node_checkin_whatsapp', target: 'node_end' },
          ],
        },
      };
    }

    // Cas Standard Prospect / Lead
    return {
      name: 'Séquence d’Accueil & Relance Intelligente',
      description:
        'Accueille les nouveaux prospects, leur envoie des ressources et notifie l’équipe.',
      graph: {
        triggers: [
          {
            id: 'trig_contact',
            type: 'CONTACT_CREATED',
            label: 'Nouveau Contact Créé',
            config: {},
          },
        ],
        nodes: [
          {
            id: 'node_welcome',
            type: 'SEND_EMAIL',
            label: 'Email d’Accueil & Présentation',
            config: {
              subject: 'Bienvenue chez Syncrolum !',
              body: '<p>Bonjour {{contact.firstName}}, voici notre présentation complète.</p>',
            },
          },
          {
            id: 'node_wait_2d',
            type: 'WAIT',
            label: 'Attendre 2 Jours',
            config: { waitType: 'DURATION', duration: 2, unit: 'DAYS' },
          },
          {
            id: 'node_sms_followup',
            type: 'SEND_SMS_WHATSAPP',
            label: 'Relance Courtoise WhatsApp',
            config: {
              channel: 'WHATSAPP',
              message:
                'Bonjour {{contact.firstName}}, avez-vous pu jeter un œil à notre document ?',
            },
          },
          {
            id: 'node_end',
            type: 'END',
            label: 'Fin du Parcours',
            config: {},
          },
        ],
        edges: [
          { id: 'es1', source: 'trig_contact', target: 'node_welcome' },
          { id: 'es2', source: 'node_welcome', target: 'node_wait_2d' },
          { id: 'es3', source: 'node_wait_2d', target: 'node_sms_followup' },
          { id: 'es4', source: 'node_sms_followup', target: 'node_end' },
        ],
      },
    };
  }
}
