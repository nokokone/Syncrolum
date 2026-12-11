import { prisma } from '@/lib/server/prisma';
import { GoogleGenAI, Type } from '@google/genai';
import { RebillingEngine } from '@/lib/syncrolum/billing/rebilling-engine';
import { debitWalletAtomically } from '@/lib/syncrolum/billing/wallet';
import {
  sendOmnichannelMessage,
  type OmnichannelDispatchResult,
} from '@/lib/syncrolum/communications/dispatcher';
import { KnowledgeRetrievalService } from './rag-retrieval';
import { AiPricingEngine } from './pricing-and-quotas';
import { AI_PRICING_XOF } from '@/lib/syncrolum/billing/ai-pricing';
import { log } from '@/lib/server/observability/log';

export interface ToolCallExecutionResult {
  tool: string;
  success: boolean;
  args: Record<string, unknown>;
  output?: unknown;
  error?: string | undefined;
}

export interface AgentExecutionResult {
  processed: boolean;
  reason?: string | undefined;
  replyText?: string | undefined;
  toolCalls?: ToolCallExecutionResult[] | undefined;
  dispatchResult?: OmnichannelDispatchResult | undefined;
  relevantContext?: string | undefined;
  tokensUsed?: number | undefined;
  billedCents?: number | undefined;
  usedProvider?: string | undefined;
  usedModel?: string | undefined;
  fallbackTriggered?: boolean | undefined;
  error?: string | undefined;
}

export interface ProcessAgentMessageOptions {
  agentId?: string | undefined;
  channel?: 'SMS' | 'WHATSAPP' | undefined;
  forceProvider?: 'google' | 'openrouter' | undefined;
  dryRun?: boolean | undefined;
  mockReplies?:
    | {
        textReply?: string | undefined;
        tokensUsed?: number | undefined;
      }
    | undefined;
}

/**
 * AgentExecutionEngine — Moteur d'exécution IA Unifié (Syncrolum V2)
 * Unifie gemini-agent.ts (RAG + Tools) et agent-service.ts (OpenRouter + Rebilling Upstash)
 * en un orchestrateur agnostique, multi-agents, multi-modèles et résilient aux pannes.
 */
export class AgentExecutionEngine {
  /**
   * Outils disponibles pour les agents
   */
  public static getToolsDeclarations(allowedTools: string[] = []) {
    const allDeclarations = [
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
    ];

    if (!allowedTools || allowedTools.length === 0) {
      return [{ functionDeclarations: allDeclarations }];
    }

    const filtered = allDeclarations.filter((d) => allowedTools.includes(d.name));
    return filtered.length > 0 ? [{ functionDeclarations: filtered }] : [];
  }

  /**
   * Point d'entrée principal pour traiter un message entrant (SMS ou WhatsApp)
   */
  static async processMessage(
    contactId: string,
    organizationId: string,
    incomingMessage: string,
    options?: ProcessAgentMessageOptions,
  ): Promise<AgentExecutionResult> {
    const startTime = Date.now();
    const channel = options?.channel ?? 'SMS';

    try {
      // 1. PRE-FLIGHT (Rebilling) : Vérification des fonds par fast-path Redis (50 XOF min)
      const hasFunds = await RebillingEngine.checkFunds(
        organizationId,
        AI_PRICING_XOF.PREFLIGHT_MIN_BALANCE_XOF,
      );
      if (!hasFunds) {
        log.warn("[ExecutionEngine] Fonds insuffisants pour déclencher l'IA", {
          organizationId,
          contactId,
        });
        return { processed: false, reason: 'INSUFFICIENT_FUNDS' };
      }

      // 2. Hydratation du Contact & Garde-fou Handover
      const contact = await prisma.contact.findUnique({
        where: { id: contactId },
        include: { organization: true },
      });

      if (!contact) {
        throw new Error('Contact introuvable');
      }

      if (contact.aiPausedAt) {
        log.info('[ExecutionEngine] Contact en pause (Handover humain actif)', { contactId });
        return { processed: false, reason: 'HANDOVER_PAUSED' };
      }

      // 3. Résolution de l'Agent IA (Table AiAgent ou fallback Organization.ai_settings)
      let agent = options?.agentId
        ? await prisma.aiAgent.findUnique({ where: { id: options.agentId } })
        : await prisma.aiAgent.findFirst({
            where: { organizationId, isActive: true },
            orderBy: { createdAt: 'asc' },
          });

      // Fallback de compatibilité vers le JSON Organization.ai_settings si aucun AiAgent en table
      if (!agent) {
        const rawSettings =
          (contact.organization?.ai_settings as Record<string, unknown> | null) ?? {};
        const isEnabled =
          typeof rawSettings.isAiEnabled === 'boolean'
            ? rawSettings.isAiEnabled
            : typeof rawSettings.isEnabled === 'boolean'
              ? rawSettings.isEnabled
              : false;

        if (!isEnabled) {
          log.info('[ExecutionEngine] IA désactivée pour cette organisation', { organizationId });
          return { processed: false, reason: 'AI_DISABLED' };
        }

        agent = {
          id: 'default-fallback-agent',
          organizationId,
          name: (rawSettings.agentName as string) || 'Assistant Virtuel',
          role: 'CLOSER',
          modelProvider: 'openrouter',
          modelId: process.env.OPENROUTER_DEFAULT_MODEL || 'deepseek/deepseek-chat',
          systemPrompt: (rawSettings.customRules as string) || '',
          tone: (rawSettings.tone as string) || 'CHALEUREUX',
          ragThreshold: 0.35,
          allowedTools: ['book_appointment', 'apply_tag', 'handover_to_human'],
          isActive: true,
          creationMode: 'GUIDED_FORM',
          executionMode: 'AUTO_PILOT',
          isPrimary: true,
          channels: ['WHATSAPP', 'SMS'],
          waitTimeSeconds: 3,
          initialMessage: null,
          collectFieldsJson: null,
          customGoalsJson: null,
          fallbackNotifyJson: null,
          brandVoiceId: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      }

      if (!agent) {
        log.info('[ExecutionEngine] Aucun agent disponible', { organizationId });
        return { processed: false, reason: 'AGENT_NOT_FOUND' };
      }

      if (!agent.isActive) {
        log.info('[ExecutionEngine] Agent inactif', { agentId: agent.id });
        return { processed: false, reason: 'AGENT_INACTIVE' };
      }

      // 4. RAG Hybride avec isolation multi-agent
      const relevantContext = await KnowledgeRetrievalService.searchRelevantContext(
        organizationId,
        incomingMessage,
        {
          threshold: agent.ragThreshold,
          ...(agent.id !== 'default-fallback-agent' ? { agentId: agent.id } : {}),
        },
      ).catch((err) => {
        log.warn('[ExecutionEngine] RAG search error, continuing without context', {
          error: err instanceof Error ? err.message : String(err),
        });
        return '';
      });

      // 5. Historique récent de conversation
      const recentLogs = contact.phone
        ? await prisma.smsMessageLog.findMany({
            where: {
              organizationId,
              OR: [{ toNumber: contact.phone }, { fromNumber: contact.phone }],
            },
            orderBy: { createdAt: 'desc' },
            take: 12,
          })
        : [];

      const history = (recentLogs ?? [])
        .slice()
        .reverse()
        .map((msg) => ({
          role: msg.status === 'RECEIVED' ? 'user' : 'assistant',
          content: msg.body,
        }));

      // Construction du Prompt Système Unifié
      const contactName =
        [contact.firstName, contact.lastName].filter(Boolean).join(' ') || 'Prospect';
      const teamName = contact.organization?.name || 'Syncrolum';
      const systemInstruction = `Tu es ${agent.name}, ${agent.role} de l'équipe "${teamName}".
Ton ton : ${agent.tone}. Tu t'adresses au prospect nommé ${contactName}.
Règles métier : ${agent.systemPrompt}

*** DONNÉES DE L'ENTREPRISE (RAG SYNCROLUM) ***
${relevantContext || 'Aucune donnée contextuelle spécifique.'}
*** FIN DES DONNÉES ***

Si la question nécessite une intervention humaine ou sort de ton champ d'action, utilise handover_to_human.`;

      // 6. Routeur LLM Agnostique avec Fallback Automatique
      const primaryProvider =
        options?.forceProvider ?? (agent.modelProvider as 'google' | 'openrouter');
      let usedProvider = primaryProvider;
      let usedModel = agent.modelId;
      let replyText = '';
      let toolResults: ToolCallExecutionResult[] = [];
      let tokensUsed = 120;
      let fallbackTriggered = false;

      // Mock local pour tests rapides ou absence de clés
      if (options?.mockReplies) {
        replyText = options.mockReplies.textReply || `Bonjour ${contactName} !`;
        tokensUsed = options.mockReplies.tokensUsed || 120;
      } else {
        try {
          const llmResult = await this.invokeModel(
            primaryProvider,
            usedModel,
            systemInstruction,
            history,
            incomingMessage,
            agent.allowedTools,
            contactId,
            organizationId,
            contact.phone,
            options?.dryRun ?? false,
          );
          replyText = llmResult.replyText;
          tokensUsed = llmResult.tokensUsed;
          toolResults = llmResult.toolResults;
        } catch (primaryError) {
          log.warn('[ExecutionEngine] Échec du provider primaire, tentative de fallback', {
            primaryProvider,
            error: primaryError instanceof Error ? primaryError.message : String(primaryError),
          });

          fallbackTriggered = true;
          // Bascule inverse : google -> openrouter ou openrouter -> google
          usedProvider = primaryProvider === 'google' ? 'openrouter' : 'google';
          usedModel = usedProvider === 'google' ? 'gemini-1.5-flash' : 'deepseek/deepseek-chat';

          const fallbackResult = await this.invokeModel(
            usedProvider,
            usedModel,
            systemInstruction,
            history,
            incomingMessage,
            agent.allowedTools,
            contactId,
            organizationId,
            contact.phone,
            options?.dryRun ?? false,
          );
          replyText = fallbackResult.replyText;
          tokensUsed = fallbackResult.tokensUsed;
          toolResults = fallbackResult.toolResults;
        }
      }

      // 7. Exécution et expédition du message (sautée si dryRun pour le Playground)
      let dispatchResult: OmnichannelDispatchResult | undefined;
      if (replyText && replyText.trim().length > 0 && !options?.dryRun) {
        dispatchResult = await sendOmnichannelMessage({
          organizationId,
          contactId,
          channel,
          body: replyText,
          isAiGenerated: true,
        });
      }

      // 8. POST-FLIGHT (Rebilling & Télémétrie) : Facturation atomique selon la grille officielle Syncrolum V2
      const promptTokens = Math.ceil(tokensUsed * 0.6);
      const completionTokens = Math.max(1, tokensUsed - promptTokens);
      const { billedXof: billedCents, providerCostEstimatedXof: providerCostCents } =
        AiPricingEngine.calculateLlmCost(usedModel, tokensUsed);
      const latencyMs = Date.now() - startTime;

      // Débit atomique du portefeuille
      await debitWalletAtomically({
        organizationId,
        serviceCategory: 'AI_TEXT',
        amountCents: billedCents,
        description: `Agent IA ${agent.name} (${tokensUsed} tokens)`,
        metadata: {
          agentId: agent.id !== 'default-fallback-agent' ? agent.id : null,
          modelId: usedModel,
          provider: usedProvider,
          tokens: tokensUsed,
        },
      }).catch((err) => {
        log.error('[ExecutionEngine] Erreur débit wallet post-flight', {
          error: err instanceof Error ? err.message : String(err),
        });
      });

      // Journalisation d'observabilité dans AiUsageLog
      await prisma.aiUsageLog
        .create({
          data: {
            organizationId,
            agentId: agent.id !== 'default-fallback-agent' ? agent.id : null,
            modelId: usedModel,
            promptTokens,
            completionTokens,
            providerCostCents,
            billedCents,
            latencyMs,
          },
        })
        .catch((err) => {
          log.warn("[ExecutionEngine] Échec d'écriture AiUsageLog", {
            error: err instanceof Error ? err.message : String(err),
          });
        });

      return {
        processed: true,
        replyText,
        toolCalls: toolResults,
        relevantContext,
        tokensUsed,
        billedCents,
        usedProvider,
        usedModel,
        fallbackTriggered,
        ...(dispatchResult ? { dispatchResult } : {}),
      };
    } catch (error: unknown) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      log.error("[ExecutionEngine] Erreur fatale dans l'exécution de l'agent IA", {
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
   * Invocation du modèle sélectionné (Google GenAI ou OpenRouter)
   */
  private static async invokeModel(
    provider: 'google' | 'openrouter',
    modelId: string,
    systemInstruction: string,
    history: Array<{ role: string; content: string }>,
    incomingMessage: string,
    allowedTools: string[],
    contactId: string,
    organizationId: string,
    contactPhone?: string | null | undefined,
    dryRun: boolean = false,
  ): Promise<{
    replyText: string;
    tokensUsed: number;
    toolResults: ToolCallExecutionResult[];
  }> {
    if (provider === 'google') {
      const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENAI_API_KEY;
      if (!apiKey || apiKey === 'mock_gemini_key') {
        return {
          replyText: "Bonjour ! Comment puis-je vous aider aujourd'hui ?",
          tokensUsed: 100,
          toolResults: [],
        };
      }

      const ai = new GoogleGenAI({ apiKey });
      const contents = [
        ...history.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        { role: 'user', parts: [{ text: incomingMessage }] },
      ];

      const cleanModelId =
        (modelId.includes('/') ? modelId.split('/')[1] : modelId) ?? 'gemini-1.5-flash';

      const response = await ai.models.generateContent({
        model: cleanModelId,
        contents,
        config: {
          systemInstruction,
          tools: this.getToolsDeclarations(allowedTools),
          temperature: 0.4,
        },
      });

      const toolResults: ToolCallExecutionResult[] = [];
      if (response.functionCalls && response.functionCalls.length > 0) {
        for (const call of response.functionCalls) {
          const res = await this.executeToolCall(
            call,
            contactId,
            organizationId,
            contactPhone,
            dryRun,
          );
          toolResults.push(res);
        }
      }

      const text = response.text || '';
      return {
        replyText: text,
        tokensUsed: 150,
        toolResults,
      };
    }

    // Provider : OpenRouter
    const openRouterApiKey = process.env.OPENROUTER_API_KEY;
    if (!openRouterApiKey || openRouterApiKey === 'mock_openrouter_key') {
      return {
        replyText: "Bonjour ! Ravi d'échanger avec vous.",
        tokensUsed: 120,
        toolResults: [],
      };
    }

    const messages = [
      { role: 'system', content: systemInstruction },
      ...history.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: incomingMessage },
    ];

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openRouterApiKey}`,
        'HTTP-Referer': process.env.APP_URL || 'https://syncrolum.com',
        'X-Title': 'Syncrolum V2 AI',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: modelId,
        messages,
        max_tokens: 250,
        temperature: 0.5,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenRouter error ${response.status}: ${errText.slice(0, 150)}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { total_tokens?: number };
    };

    const reply = data.choices?.[0]?.message?.content || '';
    const totalTokens = data.usage?.total_tokens ?? 120;

    return {
      replyText: reply,
      tokensUsed: totalTokens,
      toolResults: [],
    };
  }

  /**
   * Exécuteur de mutations CRM pour les outils de l'agent
   */
  public static async executeToolCall(
    functionCall: { name?: string | undefined; args?: Record<string, unknown> | undefined },
    contactId: string,
    orgId: string,
    contactPhone?: string | null | undefined,
    dryRun: boolean = false,
  ): Promise<ToolCallExecutionResult> {
    const { name, args = {} } = functionCall;

    if (dryRun) {
      return {
        tool: name || 'unknown',
        success: true,
        args,
        output: { simulated: true, action: name },
      };
    }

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

        await prisma.smsMessageLog.create({
          data: {
            organizationId: orgId,
            toNumber: contactPhone || '+000000000',
            body: `[IA] Tag ${tagName} appliqué.`,
            status: 'SENT',
          },
        });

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

        await prisma.smsMessageLog.create({
          data: {
            organizationId: orgId,
            toNumber: contactPhone || '+000000000',
            body: `[Handover] Contact transféré au support humain : ${reason}`,
            status: 'SENT',
          },
        });

        return {
          tool: 'handover_to_human',
          success: true,
          args,
          output: { reason, paused: true },
        };
      }

      default:
        return {
          tool: name || 'unknown',
          success: false,
          args,
          error: `Outil ${name} non reconnu.`,
        };
    }
  }
}
