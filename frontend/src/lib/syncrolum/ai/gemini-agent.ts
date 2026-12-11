import { prisma } from '@/lib/server/prisma';
import { GoogleGenAI, Type } from '@google/genai';
import {
  sendOmnichannelMessage,
  type OmnichannelDispatchResult,
} from '@/lib/syncrolum/communications/dispatcher';
import { KnowledgeRetrievalService } from './rag-retrieval';
import { log } from '@/lib/server/observability/log';

export interface ToolCallExecutionResult {
  tool: string;
  success: boolean;
  args: Record<string, unknown>;
  output?: unknown;
  error?: string;
}

export interface ProcessConversationResult {
  processed: boolean;
  reason?: string;
  toolCalls?: ToolCallExecutionResult[];
  textReply?: string;
  dispatchResult?: OmnichannelDispatchResult;
  relevantContext?: string;
  error?: string;
}

export class SyncrolumAIAgent {
  /**
   * Déclaration stricte des outils (Functions) que Gemini est autorisé à appeler.
   */
  public static getAgentTools() {
    return [
      {
        functionDeclarations: [
          {
            name: 'book_appointment',
            description: 'Planifie un rendez-vous dans le calendrier du sous-compte.',
            parameters: {
              type: Type.OBJECT,
              properties: {
                datetimeIso: {
                  type: Type.STRING,
                  description: 'Date et heure au format ISO 8601 (ex: 2026-11-20T14:30:00Z)',
                },
                durationMinutes: {
                  type: Type.INTEGER,
                  description: 'Durée en minutes (ex: 30)',
                },
              },
              required: ['datetimeIso'],
            },
          },
          {
            name: 'apply_tag',
            description: 'Ajoute un tag au prospect pour enrichir sa segmentation CRM.',
            parameters: {
              type: Type.OBJECT,
              properties: {
                tagName: {
                  type: Type.STRING,
                  description: "Nom exact du tag (ex: 'LEAD_QUALIFIE', 'URGENT', 'VIP')",
                },
              },
              required: ['tagName'],
            },
          },
          {
            name: 'handover_to_human',
            description:
              "Coupe l'IA et alerte le distributeur humain si la question est trop complexe ou hors périmètre.",
            parameters: {
              type: Type.OBJECT,
              properties: {
                reason: {
                  type: Type.STRING,
                  description: 'Raison du transfert au support humain',
                },
              },
              required: ['reason'],
            },
          },
        ],
      },
    ];
  }

  /**
   * Point d'entrée asynchrone invoqué par le webhook SMS (Sprint 1)
   */
  static async processInboundConversation(
    contactId: string,
    organizationId: string,
    incomingMessage: string,
  ): Promise<ProcessConversationResult> {
    try {
      const org = await prisma.organization.findUnique({
        where: { id: organizationId },
        select: { ai_settings: true, name: true },
      });

      const rawSettings = (org?.ai_settings as Record<string, unknown> | null) ?? {};
      const isAiEnabled =
        typeof rawSettings.isAiEnabled === 'boolean' ? rawSettings.isAiEnabled : false;

      if (!isAiEnabled) {
        log.info('[Gemini Agent] IA désactivée pour cette organisation.', { organizationId });
        return { processed: false, reason: 'AI_DISABLED' };
      }

      // 1. Hydratation du contexte conversationnel
      const contact = await prisma.contact.findUnique({
        where: { id: contactId },
      });

      if (!contact) {
        throw new Error('Contact introuvable');
      }

      // Garde-fou Handover : si l'IA a été mise en pause pour ce prospect, l'humain garde la main
      if (contact.aiPausedAt) {
        log.info('[Gemini Agent] Contact en pause (Handover humain actif).', { contactId });
        return { processed: false, reason: 'HANDOVER_PAUSED' };
      }

      const recentLogs = contact.phone
        ? await prisma.smsMessageLog.findMany({
            where: {
              organizationId,
              OR: [{ toNumber: contact.phone }, { fromNumber: contact.phone }],
            },
            orderBy: { createdAt: 'desc' },
            take: 15,
          })
        : [];

      const history = (recentLogs ?? [])
        .slice()
        .reverse()
        .map((msg) => ({
          role: msg.status === 'RECEIVED' ? 'user' : 'model',
          parts: [{ text: msg.body }],
        }));

      // 2. Recherche sémantique du contexte métier via le RAG pgvector
      const relevantContext = await KnowledgeRetrievalService.searchRelevantContext(
        organizationId,
        incomingMessage,
      ).catch((err) => {
        log.warn('[Gemini Agent] Échec de la recherche RAG, continuation sans contexte', {
          organizationId,
          error: err instanceof Error ? err.message : String(err),
        });
        return '';
      });

      // 3. Initialisation de la session Gemini 1.5 Flash
      const agentName = (rawSettings.agentName as string) || 'Assistant Virtuel';
      const objective = (rawSettings.objective as string) || 'PLAN_48H';
      const tone = (rawSettings.tone as string) || 'CHALEUREUX';
      const customRules = (rawSettings.customRules as string) || '';

      const systemInstruction = `Tu es l'assistant IA nommé ${agentName} de l'équipe "${org?.name ?? 'Syncrolum'}". 
Ton objectif : ${objective}. Ton ton : ${tone}.
Règles : ${customRules}

*** DONNÉES DE L'ENTREPRISE (UTILISE CECI POUR RÉPONDRE SI NÉCESSAIRE) ***
${relevantContext || 'Aucune donnée spécifique disponible.'}
*** FIN DES DONNÉES ***

Si tu ne trouves pas la réponse exacte dans ces données, ne l'invente pas. Utilise l'outil handover_to_human.
Si le prospect est prêt, utilise l'outil book_appointment. S'il pose une question hors périmètre, utilise handover_to_human.`;

      const apiKey = process.env.GEMINI_API_KEY;

      // Mode simulation pour tests unitaires ou environnements sans clé d'API
      if (!apiKey || apiKey === 'mock_gemini_key') {
        const text = `Bonjour ! Je suis ${agentName}. Avez-vous eu l'occasion de découvrir notre présentation ?`;
        const dispatchResult = await sendOmnichannelMessage({
          organizationId,
          contactId,
          channel: 'SMS',
          body: text,
          isAiGenerated: true,
        });

        return {
          processed: true,
          textReply: text,
          dispatchResult,
          relevantContext,
        };
      }

      const ai = new GoogleGenAI({ apiKey });

      // 4. Appel au modèle avec les outils (Function Calling)
      const response = await ai.models.generateContent({
        model: 'gemini-1.5-flash',
        contents: [...history, { role: 'user', parts: [{ text: incomingMessage }] }],
        config: {
          systemInstruction,
          tools: this.getAgentTools(),
          temperature: 0.4, // Basse température pour des actions métiers déterministes
        },
      });

      const toolResults: ToolCallExecutionResult[] = [];

      // 5. Évaluation de la réponse : Appel de fonction ou Texte classique ?
      if (response.functionCalls && response.functionCalls.length > 0) {
        for (const call of response.functionCalls) {
          const res = await this.executeToolCall(call, contactId, organizationId, contact.phone);
          toolResults.push(res);
        }

        return {
          processed: true,
          toolCalls: toolResults,
          relevantContext,
        };
      }

      if (response.text) {
        const dispatchResult = await sendOmnichannelMessage({
          organizationId,
          contactId,
          channel: 'SMS',
          body: response.text,
          isAiGenerated: true,
        });

        return {
          processed: true,
          textReply: response.text,
          dispatchResult,
          relevantContext,
        };
      }

      return { processed: true };
    } catch (error: unknown) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      log.error("[Gemini Agent] Erreur lors de l'orchestration conversationnelle", {
        error: errorMsg,
        contactId,
        organizationId,
      });
      return {
        processed: false,
        error: errorMsg,
      };
    }
  }

  /**
   * Moteur d'exécution des mutations en base de données
   */
  public static async executeToolCall(
    functionCall: { name?: string | undefined; args?: Record<string, unknown> | undefined },
    contactId: string,
    orgId: string,
    contactPhone?: string | null | undefined,
  ): Promise<ToolCallExecutionResult> {
    const { name, args = {} } = functionCall;

    switch (name) {
      case 'apply_tag': {
        const tagName = String(args.tagName || '').trim();
        if (!tagName) {
          return { tool: 'apply_tag', success: false, args, error: 'Nom du tag vide' };
        }

        const currentContact = await prisma.contact.findUnique({
          where: { id: contactId },
          select: { tags: true },
        });

        const updatedTags = Array.from(new Set([...(currentContact?.tags || []), tagName]));

        await prisma.contact.update({
          where: { id: contactId },
          data: { tags: updatedTags },
        });

        // Journalisation de l'action dans l'historique conversationnel
        await prisma.smsMessageLog.create({
          data: {
            organizationId: orgId,
            toNumber: contactPhone || '+000000000',
            body: `[IA] Tag ${tagName} appliqué.`,
            status: 'SENT',
          },
        });

        log.info('[Gemini Agent] Tag CRM appliqué par IA', { contactId, tagName });
        return { tool: 'apply_tag', success: true, args, output: { tagName } };
      }

      case 'book_appointment': {
        const datetimeIso = String(args.datetimeIso || '');
        const durationMinutes =
          typeof args.durationMinutes === 'number' ? args.durationMinutes : 30;
        const startAt = new Date(datetimeIso);

        if (Number.isNaN(startAt.getTime())) {
          return { tool: 'book_appointment', success: false, args, error: 'Date ISO invalide' };
        }

        const endAt = new Date(startAt.getTime() + durationMinutes * 60 * 1000);

        const appointment = await prisma.appointment.create({
          data: {
            organizationId: orgId,
            contactId,
            title: 'Rendez-vous Découverte (Planifié par IA)',
            startAt,
            endAt,
            status: 'CONFIRMED',
          },
        });

        const formattedDate = startAt.toLocaleString('fr-CI', {
          dateStyle: 'full',
          timeStyle: 'short',
        });

        const confirmationBody = `C'est noté, votre rendez-vous est confirmé pour le ${formattedDate}.`;

        await sendOmnichannelMessage({
          organizationId: orgId,
          contactId,
          channel: 'SMS',
          body: confirmationBody,
          isAiGenerated: true,
        });

        log.info('[Gemini Agent] Rendez-vous planifié par IA', {
          contactId,
          appointmentId: appointment.id,
          startAt,
        });

        return {
          tool: 'book_appointment',
          success: true,
          args,
          output: { appointmentId: appointment.id, startAt },
        };
      }

      case 'handover_to_human': {
        const reason = String(args.reason || 'Demande complexe ou hors périmètre');

        await prisma.contact.update({
          where: { id: contactId },
          data: { aiPausedAt: new Date() },
        });

        // Journalisation du transfert
        await prisma.smsMessageLog.create({
          data: {
            organizationId: orgId,
            toNumber: contactPhone || '+000000000',
            body: `[Handover] Contact transféré au distributeur humain : ${reason}`,
            status: 'SENT',
          },
        });

        log.warn("[Gemini Agent] Transfert d'urgence au distributeur humain", {
          contactId,
          organizationId: orgId,
          reason,
        });

        return {
          tool: 'handover_to_human',
          success: true,
          args,
          output: { reason, paused: true },
        };
      }

      default:
        log.warn('[Gemini Agent] Outil inconnu appelé par le modèle', { name, args });
        return {
          tool: name || 'unknown',
          success: false,
          args,
          error: `Outil ${name} non reconnu.`,
        };
    }
  }
}
