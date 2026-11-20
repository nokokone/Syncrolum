import { GoogleGenAI } from '@google/genai';
import { log } from '@/lib/server/observability/log';
import { ASK_AI_TOOL_DECLARATIONS, executeAskAiTool, type AskAiToolResult } from './ask-ai-tools';

export interface AskAiActionData {
  type: string;
  paymentLink?: {
    orderId: string;
    paymentUrl: string;
    amountXof: number;
    formattedAmount: string;
    recipientName?: string;
    recipientPhone?: string;
    whatsappShareUrl: string;
    whatsappText: string;
  };
  coldLeads?: Array<{
    id: string;
    name: string;
    phone?: string | null;
    daysInactive: number;
  }>;
  suggestedFollowUpText?: string;
  contact?: Record<string, unknown>;
  contacts?: Array<Record<string, unknown>>;
  deals?: Array<Record<string, unknown>>;
  funnel?: Record<string, unknown>;
  post?: Record<string, unknown>;
  snapshot?: Record<string, unknown>;
  metrics?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface AskAiProcessResult {
  replyText: string;
  actionData?: AskAiActionData;
  toolExecuted?: string;
}

/**
 * Extrait les intentions et paramètres à partir du prompt utilisateur (fallback déterministe)
 */
export function extractPaymentIntent(prompt: string): {
  isPayment: boolean;
  amountXof?: number;
  recipientName?: string;
} {
  const lower = prompt.toLowerCase();
  const paymentKeywords = [
    'lien',
    'paiement',
    'mobile money',
    'xof',
    'fcfa',
    'cfa',
    'payer',
    'wave',
    'orange money',
    'momo',
    'facture',
  ];
  const hasPaymentKeyword = paymentKeywords.some((k) => lower.includes(k));

  if (!hasPaymentKeyword) return { isPayment: false };

  // Extraction du montant (ex: 25 000, 25000, 10000, 35000)
  const amountMatch = prompt.match(/(\d+[\s\d]*)\s*(?:xof|fcfa|f|frs)?/i);
  let amountXof: number | undefined;

  if (amountMatch && amountMatch[1]) {
    const rawNumber = amountMatch[1].replace(/\s+/g, '');
    const num = parseInt(rawNumber, 10);
    if (!isNaN(num) && num >= 100) {
      amountXof = num;
    }
  }

  // Extraction du nom après "pour" (ex: "pour Kouassi", "pour Jean-Marc")
  const recipientMatch = prompt.match(/pour\s+([A-Za-zÀ-ÿ-]+)/i);
  const recipientName = recipientMatch?.[1] ? recipientMatch[1].trim() : undefined;

  return {
    isPayment: amountXof !== undefined,
    ...(amountXof !== undefined ? { amountXof } : {}),
    ...(recipientName !== undefined ? { recipientName } : {}),
  };
}

/**
 * Routeur Déterministe d'Intentions (Zero-Latency Fallback couvrant les 10 outils)
 */
async function routeDeterministicIntent(
  prompt: string,
  organizationId: string,
  userId: string,
): Promise<AskAiToolResult | null> {
  const lower = prompt.toLowerCase();

  // 1. PAIEMENTS XOF
  const payment = extractPaymentIntent(prompt);
  if (payment.isPayment && payment.amountXof) {
    return executeAskAiTool(
      'create_bictorys_payment_link',
      {
        amountXof: payment.amountXof,
        recipientName: payment.recipientName || 'Client',
      },
      { organizationId, userId },
    );
  }

  // 2. RÉSUMÉ DE CONTACT (Fiche 360°)
  if (
    lower.includes('résume') ||
    lower.includes('resume') ||
    lower.includes('fiche de') ||
    lower.includes('historique de')
  ) {
    const match = prompt.match(/(?:de|d')\s+([A-Za-zÀ-ÿ-]+)/i);
    const targetName = match?.[1] || '';
    if (targetName) {
      return executeAskAiTool(
        'summarize_contact',
        { contactNameOrId: targetName },
        { organizationId, userId },
      );
    }
  }

  // 3. CHANGEMENT STATUT / PARRAIN (UPSERT)
  if (
    lower.includes('passe ') ||
    lower.includes('statut') ||
    lower.includes('parrain') ||
    lower.includes('filleul')
  ) {
    const nameMatch = prompt.match(/passe\s+([A-Za-zÀ-ÿ-]+)/i);
    const sponsorMatch =
      prompt.match(/parrain\s+([A-Za-zÀ-ÿ-]+)/i) || prompt.match(/sous\s+([A-Za-zÀ-ÿ-]+)/i);
    let targetStatus: string | undefined;
    if (lower.includes('filleul')) targetStatus = 'FILLEUL';
    else if (lower.includes('actif')) targetStatus = 'ACTIF';
    else if (lower.includes('leader')) targetStatus = 'LEADER';
    else if (lower.includes('prospect')) targetStatus = 'PROSPECT';

    if (nameMatch?.[1] || sponsorMatch?.[1]) {
      return executeAskAiTool(
        'upsert_contact',
        {
          firstName: nameMatch?.[1],
          distributorStatus: targetStatus,
          sponsorName: sponsorMatch?.[1],
        },
        { organizationId, userId },
      );
    }
  }

  // 4. PIPELINE : DEALS BLOQUÉS & DÉPLACEMENT
  if (lower.includes('bloqué') || lower.includes('bloque') || lower.includes('14 jours')) {
    const daysMatch = prompt.match(/(\d+)\s*jours?/i);
    const days = daysMatch?.[1] ? parseInt(daysMatch[1], 10) : 14;
    return executeAskAiTool(
      'list_opportunities',
      { inactiveDays: days },
      { organizationId, userId },
    );
  }

  if (lower.includes('déplace') || (lower.includes('passe') && lower.includes('relance'))) {
    const stageMatch = prompt.match(/en\s+(relance|gagné|perdu|qualifié)/i);
    if (stageMatch?.[1]) {
      return executeAskAiTool(
        'move_opportunity_stage',
        {
          dealIdOrTitle: 'deal',
          targetStageName: stageMatch[1],
        },
        { organizationId, userId },
      );
    }
  }

  // 5. FUNNELS : TUNNEL DE VENTE LEAD MAGNET
  if (lower.includes('tunnel') || lower.includes('funnel')) {
    const topicMatch = prompt.match(/sur\s+(.+)$/i);
    const topic = topicMatch?.[1]?.trim() || 'Perte de poids & Bien-être';
    return executeAskAiTool(
      'generate_funnel_draft',
      {
        name: `Tunnel Lead Magnet ${topic.slice(0, 30)}`,
        topic,
        type: 'LEAD_MAGNET',
      },
      { organizationId, userId },
    );
  }

  // 6. SOCIAL : POST FACEBOOK / LINKEDIN
  if (
    lower.includes('post') ||
    lower.includes('publie') ||
    lower.includes('programme') ||
    lower.includes('facebook') ||
    lower.includes('linkedin')
  ) {
    let platform = 'facebook';
    if (lower.includes('linkedin')) platform = 'linkedin';
    if (lower.includes('instagram')) platform = 'instagram';

    return executeAskAiTool(
      'draft_or_schedule_social_post',
      {
        caption: `🚀 Découvrez comment transformer vos défis en opportunités avec notre approche innovante ! Cliquez pour en savoir plus. #MLMAfrique #Opportunité #Leadership`,
        platforms: [platform],
        scheduledDateText: lower.includes('demain') ? 'demain à 18h' : undefined,
      },
      { organizationId, userId },
    );
  }

  // 7. EMAILS & WHATSAPP : MESSAGE DE GROUPE PAR TAG
  if (lower.includes('tagué') || lower.includes('tag') || lower.includes('suivi')) {
    const tagMatch = prompt.match(/tagués?\s+([A-Za-z0-9_-]+)/i);
    const tag = tagMatch?.[1] || 'Webinaire-Nov';
    return executeAskAiTool(
      'send_bulk_tag_or_message',
      {
        targetTag: tag,
        channel: 'WHATSAPP',
        messageText:
          'Bonjour ! Merci pour votre participation à notre session. Voici les ressources exclusives promises pour passer à l action dès aujourd hui.',
      },
      { organizationId, userId },
    );
  }

  // 8. CLOSER IA & RAG
  if (
    lower.includes('closer') ||
    lower.includes('bienvenue') ||
    lower.includes('posologie') ||
    lower.includes('documents')
  ) {
    if (lower.includes('documents') || lower.includes('posologie') || lower.includes('cherche')) {
      return executeAskAiTool(
        'configure_ai_agent_or_rag',
        {
          action: 'SEARCH_RAG',
          searchQuery: prompt,
        },
        { organizationId, userId },
      );
    } else {
      return executeAskAiTool(
        'configure_ai_agent_or_rag',
        {
          action: 'UPDATE_AGENT',
          welcomeMessageOrPrompt: prompt,
        },
        { organizationId, userId },
      );
    }
  }

  // 9. DUPLICATION MLM : SNAPSHOT LEADER
  if (
    lower.includes('snapshot') ||
    lower.includes('duplication') ||
    lower.includes('cloné') ||
    lower.includes('clone')
  ) {
    return executeAskAiTool(
      'create_or_list_snapshots',
      { action: 'LIST' },
      { organizationId, userId },
    );
  }

  // 10. KPIS & WALLET
  if (
    lower.includes('chiffre d') ||
    lower.includes('ca ') ||
    lower.includes('revenu') ||
    lower.includes('wallet') ||
    lower.includes('solde')
  ) {
    return executeAskAiTool(
      'get_dashboard_metrics_and_wallet',
      { period: 'WEEK' },
      { organizationId, userId },
    );
  }

  // 11. RECHERCHE SIMPLE CONTACTS
  if (lower.includes('trouve') || lower.includes('qui sont') || lower.includes('cherche')) {
    const match = prompt.match(/(?:cherche|trouve|sont)\s+([A-Za-zÀ-ÿ-]+)/i);
    const query = match?.[1] || '';
    return executeAskAiTool('search_contacts', { query }, { organizationId, userId });
  }

  return null;
}

/**
 * Moteur Copilote Ask AI avec 10 Outils Function Calling
 */
export async function processAskAiPrompt(params: {
  prompt: string;
  organizationId: string;
  userId: string;
  conversationId?: string;
}): Promise<AskAiProcessResult> {
  const { prompt, organizationId, userId } = params;

  // 1. TENTATIVE AVEC GEMINI FUNCTION CALLING (Si clé disponible)
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;

  if (apiKey && apiKey !== 'mock_key' && !apiKey.startsWith('mock_')) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const geminiTools = [
        {
          functionDeclarations: ASK_AI_TOOL_DECLARATIONS as unknown as Array<{
            name: string;
            description: string;
            parameters?: Record<string, unknown>;
          }>,
        },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-2.0-flash-001',
        contents: prompt,
        config: {
          systemInstruction:
            'Tu es Syncrolum Ask AI, le copilote intelligent tout-en-un pour les leaders MLM africains (Côte d Ivoire, Sénégal, Cameroun). ' +
            'Tu as accès à 10 outils pour piloter le CRM, générer des liens Mobile Money Bictorys (Wave, OM, MoMo), gérer les pipelines de vente, ' +
            'créer des tunnels Lead Magnet, planifier des posts sur les réseaux sociaux, gérer la duplication MLM (Snapshots Leader) et surveiller les KPIs financiers en XOF. ' +
            'Appelle l outil approprié dès que l intention correspond à l une de ces fonctions.',
          tools: geminiTools as unknown as Array<{
            functionDeclarations?: Array<{
              name: string;
              description: string;
              parameters?: Record<string, unknown>;
            }>;
          }>,
        },
      });

      // Vérifier si Gemini a appelé un outil (Function Calling)
      const resWithCalls = response as unknown as {
        functionCalls?: Array<{ name: string; args?: Record<string, unknown> }>;
      };
      const functionCalls = resWithCalls.functionCalls;
      const call = functionCalls?.[0];
      if (call) {
        const toolResult = await executeAskAiTool(call.name, call.args || {}, {
          organizationId,
          userId,
        });

        return {
          replyText: toolResult.message,
          actionData: (toolResult.actionData as AskAiActionData) || undefined,
          toolExecuted: toolResult.toolName,
        };
      }

      // Si Gemini a directement répondu avec du texte sans outil
      const rawText = (response as { text?: unknown }).text;
      const responseText =
        typeof rawText === 'function' ? rawText() : (rawText as string | undefined);
      if (responseText && responseText.trim()) {
        return {
          replyText: responseText.trim(),
        };
      }
    } catch (err) {
      log.warn(
        '[AskAiEngine] Gemini function calling failed, falling back to deterministic router',
        {
          error: err instanceof Error ? err.message : String(err),
        },
      );
    }
  }

  // 2. ROUTEUR DÉTERMINISTE (Fallback immédiat et robuste)
  const deterministicResult = await routeDeterministicIntent(prompt, organizationId, userId);
  if (deterministicResult) {
    return {
      replyText: deterministicResult.message,
      actionData: (deterministicResult.actionData as AskAiActionData) || undefined,
      toolExecuted: deterministicResult.toolName,
    };
  }

  // 3. RÉPONSE CONVERSATIONNELLE GÉNÉRALE (Assistance MLM & Coaching)
  const defaultReply =
    `Je suis **Syncrolum Ask AI**, votre copilote opérationnel MLM.\n\n` +
    `Je peux exécuter directement vos actions par la voix ou le texte :\n` +
    `• **Paiements :** « Génère un lien Wave/OM de 35 000 XOF pour le Pack Leader »\n` +
    `• **CRM & Équipe :** « Résume l'historique de Koffi avant mon appel » ou « Passe Awa en statut Filleul »\n` +
    `• **Pipelines :** « Montre-moi les deals bloqués depuis 14 jours et passe-les en Relance »\n` +
    `• **Tunnels :** « Crée un tunnel Lead Magnet sur la perte de poids avec WhatsApp »\n` +
    `• **Réseaux Sociaux :** « Écris un post Facebook sur cette tendance et programme-le demain à 18h »\n` +
    `• **Duplication :** « Donne-moi mon code Snapshot Leader et combien de filleuls l'ont cloné »\n` +
    `• **Finances :** « Quel est mon chiffre d'affaires XOF cette semaine et mon solde IA ? »\n\n` +
    `Que souhaitez-vous lancer dès maintenant ?`;

  return {
    replyText: defaultReply,
  };
}
