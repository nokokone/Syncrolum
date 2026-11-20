import { prisma } from '@/lib/server/prisma';
import { RebillingEngine } from '@/lib/syncrolum/billing/rebilling-engine';
import {
  sendOmnichannelMessage,
  type OmnichannelDispatchResult,
} from '@/lib/syncrolum/communications/dispatcher';
import { log } from '@/lib/server/observability/log';

export interface ProcessInboundResult {
  processed: boolean;
  reason?: string;
  replyText?: string;
  tokensUsed?: number;
  dispatchResult?: OmnichannelDispatchResult;
  error?: string;
}

/**
 * Agent IA de Clôture et de Qualification Conversationnelle MLM (Syncrolum Closer).
 * Analyse le contexte entrant, vérifie la solvabilité du sous-compte (Fast-path Redis),
 * invoque le modèle de langage via OpenRouter (DeepSeek-Chat ou Claude 3.5 Haiku),
 * applique la re-facturation à marge x4 (cerveau) et expédie la réponse via le dispatcher (télécom).
 */
export class ConversationalAIAgent {
  /**
   * Méthode invoquée automatiquement lors de la réception d'un SMS ou message WhatsApp.
   */
  static async processInboundMessage(
    contactId: string,
    organizationId: string,
    incomingText: string,
    channel: 'SMS' | 'WHATSAPP' = 'SMS',
  ): Promise<ProcessInboundResult> {
    const DEFAULT_MODEL = process.env.OPENROUTER_DEFAULT_MODEL || 'deepseek/deepseek-chat';
    const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

    // 1. PRE-FLIGHT (Rebilling) : L'organisation a-t-elle le budget pour réfléchir ?
    // Vérification Fast-path Upstash Redis : 50 centimes minimum requis
    const hasFunds = await RebillingEngine.checkFunds(organizationId, 50);
    if (!hasFunds) {
      console.warn(
        `[AI Agent] Fonds insuffisants pour l'Org ${organizationId}. Mode manuel forcé.`,
      );
      log.warn(
        '[AI Agent] Fonds insuffisants pour déclencher le Closer IA. Bascule en mode manuel.',
        {
          organizationId,
          contactId,
        },
      );
      return { processed: false, reason: 'INSUFFICIENT_FUNDS' }; // L'IA se tait, traitement humain
    }

    // 2. Hydratation du Contexte : Qui est le prospect ?
    const contact = await prisma.contact.findUnique({
      where: { id: contactId },
      include: {
        organization: true,
      },
    });

    if (!contact) {
      throw new Error('Contact introuvable');
    }

    // Garde-fou Handover : si un conseiller humain a pris la main, l'IA se tait
    if (contact.aiPausedAt) {
      console.warn(
        `[AI Agent] Contact ${contactId} en pause (Handover humain actif). Mode manuel forcé.`,
      );
      log.info('[AI Agent] Contact en pause (Handover humain actif). Mode manuel forcé.', {
        organizationId,
        contactId,
      });
      return { processed: false, reason: 'HANDOVER_PAUSED' };
    }

    // Délégation au moteur d'exécution unifié V2 si des agents IA sont configurés pour l'organisation
    const hasAiAgent = await prisma.aiAgent
      ?.findFirst({
        where: { organizationId, isActive: true },
        select: { id: true },
      })
      .catch(() => null);

    if (hasAiAgent) {
      const { AgentExecutionEngine } = await import('./execution-engine');
      const v2Result = await AgentExecutionEngine.processMessage(
        contactId,
        organizationId,
        incomingText,
        {
          channel,
        },
      );
      return {
        processed: v2Result.processed,
        ...(v2Result.reason ? { reason: v2Result.reason } : {}),
        ...(v2Result.replyText ? { replyText: v2Result.replyText } : {}),
        ...(typeof v2Result.tokensUsed === 'number' ? { tokensUsed: v2Result.tokensUsed } : {}),
        ...(v2Result.dispatchResult ? { dispatchResult: v2Result.dispatchResult } : {}),
        ...(v2Result.error ? { error: v2Result.error } : {}),
      };
    }

    // Vérification du Kill-Switch personnalisé dans les paramètres IA de l'organisation
    const rawAiSettings =
      (contact.organization?.ai_settings as Record<string, unknown> | null) ??
      ((contact.organization as unknown as { aiSettings?: unknown })?.aiSettings as Record<
        string,
        unknown
      > | null) ??
      {};
    const isAiEnabled =
      typeof rawAiSettings.isEnabled === 'boolean' ? rawAiSettings.isEnabled : true;
    if (!isAiEnabled) {
      console.warn(
        `[AI Agent] Agent IA désactivé (Kill-Switch) pour l'Org ${organizationId}. Mode manuel forcé.`,
      );
      log.info("[AI Agent] Agent IA désactivé par l'utilisateur. Mode manuel forcé.", {
        organizationId,
        contactId,
      });
      return { processed: false, reason: 'AI_DISABLED_BY_USER' };
    }

    const contactName =
      [contact.firstName, contact.lastName].filter(Boolean).join(' ') || 'Prospect';

    // Récupération des 10 derniers messages pour optimiser la fenêtre de contexte et les tokens
    const recentLogs = contact.phone
      ? await prisma.smsMessageLog.findMany({
          where: {
            organizationId,
            OR: [{ toNumber: contact.phone }, { fromNumber: contact.phone }],
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
      : [];

    // Chronologie ascendante pour l'historique de conversation OpenRouter
    const messagesForAI = recentLogs.reverse().map((msg) => ({
      role: msg.status === 'RECEIVED' ? ('user' as const) : ('assistant' as const),
      content: msg.body,
    }));

    // 3. Prompt Système : Personnalité et éthique du Closer Virtuel (dynamique selon les paramètres)
    const teamName = contact.organization?.name || 'Syncrolum';
    const agentName = (rawAiSettings.agentName as string) || "l'assistant de qualification";
    const tone = (rawAiSettings.tone as string) || 'CHALEUREUX';
    const objective = (rawAiSettings.objective as string) || 'PLAN_48H';
    const customRules =
      (rawAiSettings.customRules as string) ||
      'Tutoyer le prospect. Ne jamais garantir de revenus financiers précis.';

    const toneText =
      tone === 'CHALEUREUX'
        ? 'amical, chaleureux et enthousiaste (utilise quelques emojis)'
        : tone === 'PRO'
          ? 'professionnel, poli et rassurant (vouvoiement de rigueur)'
          : 'direct, persuasif et orienté action';

    const objectiveText =
      objective === 'PLAN_48H'
        ? 'le pousser à cliquer sur le lien de son Plan 48h pour démarrer'
        : objective === 'CALL'
          ? 'le convaincre de réserver un appel téléphonique avec moi'
          : 'répondre à ses questions sur les produits';

    const systemPrompt = {
      role: 'system' as const,
      content: `Tu es ${agentName}, l'assistant de qualification MLM de l'équipe "${teamName}". 
Tu t'adresses au prospect nommé ${contactName}.
Ton ton doit être ${toneText}.
Ton objectif final dans cette conversation est de ${objectiveText}.
Règles strictes : ${customRules}`,
    };

    try {
      let aiReplyText = '';
      let tokensUsed = 0;

      // 4. Appel à l'API OpenRouter (DeepSeek / Claude)
      if (!OPENROUTER_API_KEY || OPENROUTER_API_KEY === 'mock_openrouter_key') {
        // Mode simulation locale / tests sans clé API
        aiReplyText = `Bonjour ${contactName} ! Ravi d'échanger avec vous. Avez-vous eu l'occasion de découvrir notre plan 48h pour démarrer en toute sérénité ? 🚀`;
        tokensUsed = 120;
      } else {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${OPENROUTER_API_KEY}`,
            'HTTP-Referer': process.env.APP_URL || 'https://syncrolum.com',
            'X-Title': 'Syncrolum AI',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: DEFAULT_MODEL,
            messages: [systemPrompt, ...messagesForAI, { role: 'user', content: incomingText }],
            max_tokens: 150,
            temperature: 0.7,
          }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`OpenRouter API error (${response.status}): ${errorText.slice(0, 200)}`);
        }

        const aiData = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          usage?: { total_tokens?: number };
        };

        aiReplyText = aiData.choices?.[0]?.message?.content || '';
        tokensUsed = aiData.usage?.total_tokens ?? 120;
      }

      // 5. POST-FLIGHT (Rebilling) : Facturation de la réflexion IA (Marge brute x4)
      // Coût brut fournisseur : 0.05 centimes XOF par token (minimum 1 centime)
      const providerCostCents = Math.max(1, Math.ceil(tokensUsed * 0.05));

      await RebillingEngine.chargeUsage({
        organizationId,
        category: 'AI_TEXT',
        providerCostCents,
        markupMultiplier: 4.0,
        description: `Agent IA DeepSeek (${tokensUsed} tokens)`,
        metadata: {
          model: DEFAULT_MODEL,
          contact_id: contactId,
          tokens: tokensUsed,
        },
      });

      // 6. Expédition au monde réel (qui déclenchera aussi la facturation télécom SMS x3 dans le dispatcher)
      const dispatchResult = await sendOmnichannelMessage({
        organizationId,
        contactId,
        channel,
        body: aiReplyText,
        isAiGenerated: true,
      });

      return {
        processed: true,
        replyText: aiReplyText,
        tokensUsed,
        dispatchResult,
      };
    } catch (error) {
      console.error('[AI Agent] Échec de la génération:', error);
      log.error("[AI Agent] Échec de la génération ou de la facturation de l'Agent IA", {
        error: error instanceof Error ? error.message : String(error),
        organizationId,
        contactId,
      });
      // En cas de panne de l'API, on ne facture rien et le leader prend le relais
      return {
        processed: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
