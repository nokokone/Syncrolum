import { prisma } from '@/lib/server/prisma';
import { GoogleGenAI } from '@google/genai';
import { log } from '@/lib/server/observability/log';
import { getProvider, breaker } from '@/lib/server/payments/provider-singleton';

export interface AskAiActionData {
  type: 'PAYMENT_LINK' | 'COLD_LEADS' | 'CONTACT_FOUND' | 'TASK_CREATED' | 'INFO';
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
  contact?: {
    id: string;
    name: string;
    phone?: string | null;
    email?: string | null;
    status: string;
    tags: string[];
  };
}

export interface AskAiProcessResult {
  replyText: string;
  actionData?: AskAiActionData;
}

/**
 * Extrait les intentions et paramètres à partir du prompt utilisateur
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

  // Extraction du montant (ex: 25 000, 25000, 10000, 50k)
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
 * Moteur Copilote Ask AI
 */
export async function processAskAiPrompt(params: {
  prompt: string;
  organizationId: string;
  userId: string;
  conversationId?: string;
}): Promise<AskAiProcessResult> {
  const { prompt, organizationId } = params;
  const lower = prompt.toLowerCase();

  // 1. DÉTECTION INTENTION : LIEN DE PAIEMENT MOBILE MONEY
  const paymentIntent = extractPaymentIntent(prompt);
  let generatedPayment: AskAiActionData['paymentLink'] | undefined;

  if (paymentIntent.isPayment && paymentIntent.amountXof) {
    try {
      const amount = paymentIntent.amountXof;
      const recipientName = paymentIntent.recipientName || 'Client';

      // Recherche optionnelle du contact par prénom / nom
      let contactPhone = '';
      if (paymentIntent.recipientName) {
        const contact = await prisma.contact.findFirst({
          where: {
            organizationId,
            OR: [
              { firstName: { contains: paymentIntent.recipientName, mode: 'insensitive' } },
              { lastName: { contains: paymentIntent.recipientName, mode: 'insensitive' } },
            ],
          },
        });
        if (contact?.phone) {
          contactPhone = contact.phone;
        }
      }

      // Création de l'Order
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const order = await prisma.order.create({
        data: {
          organizationId,
          amount,
          currency: 'XOF',
          status: 'PENDING',
          provider: 'bictorys',
          customerName: recipientName,
          customerPhone: contactPhone || null,
          expiresAt,
          metadata: {
            title: `Lien de paiement pour ${recipientName}`,
            source: 'ASK_AI_COPILOT',
          },
        },
      });

      // Bictorys Provider
      const provider = getProvider();
      const publicUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://app.syncrolum.com';

      const chargeResult = await breaker.execute(() =>
        provider.charge({
          amount,
          currency: 'XOF',
          customer: {
            name: recipientName,
            ...(contactPhone ? { phone: contactPhone } : {}),
          },
          successUrl: `${publicUrl}/app/payments?status=success&orderId=${order.id}`,
          failureUrl: `${publicUrl}/app/payments?status=failed&orderId=${order.id}`,
          externalRef: order.id,
          metadata: {
            orderId: order.id,
            source: 'ASK_AI_COPILOT',
          },
        }),
      );

      await prisma.order.update({
        where: { id: order.id },
        data: {
          providerChargeId: chargeResult.providerChargeId,
          paymentUrl: chargeResult.paymentUrl,
        },
      });

      const formattedAmount = `${new Intl.NumberFormat('fr-FR').format(amount)} XOF`;
      const greeting = `Bonjour ${recipientName}, `;
      const whatsappText = `${greeting}voici votre lien sécurisé Mobile Money (Wave, Orange Money, MTN MoMo) de ${formattedAmount} : ${chargeResult.paymentUrl}`;
      const cleanPhone = contactPhone.replace(/[^0-9]/g, '');
      const whatsappShareUrl = cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappText)}`
        : `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

      generatedPayment = {
        orderId: order.id,
        paymentUrl: chargeResult.paymentUrl,
        amountXof: amount,
        formattedAmount,
        recipientName,
        ...(contactPhone ? { recipientPhone: contactPhone } : {}),
        whatsappShareUrl,
        whatsappText,
      };
    } catch (err) {
      log.warn('[AskAiEngine] Failed to generate payment link', {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // 2. DÉTECTION INTENTION : RELANCE PROSPECTS FROIDS
  const hasColdLeadsIntent =
    lower.includes('prospect') &&
    (lower.includes('froid') || lower.includes('relance') || lower.includes('inactif'));

  let coldLeadsFound: AskAiActionData['coldLeads'] | undefined;
  let suggestedFollowUp: string | undefined;

  if (hasColdLeadsIntent) {
    try {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const contacts = await prisma.contact.findMany({
        where: {
          organizationId,
          OR: [
            { stage: 'PROSPECT' },
            { tags: { hasSome: ['PROSPECT', 'FROID', 'INACTIF'] } },
            { updatedAt: { lt: sevenDaysAgo } },
          ],
        },
        take: 5,
        orderBy: { updatedAt: 'asc' },
      });

      coldLeadsFound = contacts.map((c) => {
        const diffMs = Date.now() - c.updatedAt.getTime();
        const days = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
        const fullName = [c.firstName, c.lastName].filter(Boolean).join(' ') || 'Prospect';
        return {
          id: c.id,
          name: fullName,
          phone: c.phone || '',
          daysInactive: days,
        };
      });

      suggestedFollowUp = `Bonjour [Prénom], j'espère que tu vas bien ! Je voulais prendre de tes nouvelles concernant notre dernière discussion sur l'opportunité. As-tu pu jeter un œil à la présentation ? Je reste disponible si tu as la moindre question !`;
    } catch (err) {
      log.warn('[AskAiEngine] Failed to query cold leads', {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // 3. SYNTHÈSE DE LA RÉPONSE AVEC GEMINI FLASH OU TEMPLATE CONVERSATIONNEL
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;

  if (generatedPayment || coldLeadsFound) {
    let text = '';
    if (generatedPayment) {
      text += `✅ **Lien de paiement Mobile Money généré !**\n\n`;
      text += `J'ai créé un lien de **${generatedPayment.formattedAmount}** pour **${generatedPayment.recipientName}**. Le lien prend en charge Wave, Orange Money et MTN MoMo.\n`;
      text += `Vous pouvez le copier ou l'envoyer en 1 clic sur WhatsApp.\n\n`;
    }

    if (coldLeadsFound && coldLeadsFound.length > 0) {
      text += `❄️ **${coldLeadsFound.length} prospects inactifs identifiés pour relance :**\n`;
      for (const lead of coldLeadsFound) {
        text += `• **${lead.name}** (inactif depuis ${lead.daysInactive} jours)\n`;
      }
      text += `\nUn script de relance prêt à copier a été préparé pour vous.`;
    } else if (hasColdLeadsIntent) {
      text += `❄️ Aucun prospect froid de plus de 7 jours trouvé. Votre pipe est parfaitement à jour !`;
    }

    return {
      replyText: text.trim(),
      actionData: {
        type: generatedPayment ? 'PAYMENT_LINK' : 'COLD_LEADS',
        ...(generatedPayment ? { paymentLink: generatedPayment } : {}),
        ...(coldLeadsFound ? { coldLeads: coldLeadsFound } : {}),
        ...(suggestedFollowUp ? { suggestedFollowUpText: suggestedFollowUp } : {}),
      },
    };
  }

  // 4. RÉPONSE GÉNÉRALE / COACHING MLM VIA GEMINI FLASH
  if (apiKey && apiKey !== 'mock_gemini_key') {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const promptText = `
Tu es "Ask AI", le copilote d'exploitation intelligent de la plateforme Syncrolum pour les leaders et distributeurs MLM en Afrique francophone.
Tu es concis, chaleureux, orienté action et business. Tu réponds directement en français.

Question de l'utilisateur :
"${prompt}"

Consignes :
1. Donne une réponse claire, motivante et immédiatement actionnable.
2. Si la question concerne une action dans l'application (lien de paiement, prospect, campagne, tunnel), explique comment faire ou propose les étapes claires.
3. Utilise un formatage Markdown élégant avec des puces et du gras.
`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.0-flash-001',
        contents: promptText,
      });

      return {
        replyText:
          response.text ||
          "J'ai bien reçu votre demande. Que souhaitez-vous que nous fassions ensuite ?",
        actionData: { type: 'INFO' },
      };
    } catch (err) {
      log.warn('[AskAiEngine] Gemini general answer failed', {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // Fallback élégant si pas d'API externe
  return {
    replyText: `Je suis votre copilote Syncrolum. Vous pouvez me demander par la voix ou par écrit :\n\n• « *Crée un lien Mobile Money de 25 000 XOF pour Kouassi* »\n• « *Relance mes prospects froids de plus de 7 jours* »\n• « *Trouve les coordonnées de mon prospect* »\n• « *Donne-moi un script de closing WhatsApp* »`,
    actionData: { type: 'INFO' },
  };
}
