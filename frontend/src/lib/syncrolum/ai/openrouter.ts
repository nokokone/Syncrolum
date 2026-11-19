import { RebillingEngine } from '@/lib/syncrolum/billing/rebilling-engine';
import { log } from '@/lib/server/observability/log';

export interface OpenRouterUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface OpenRouterResponse {
  text: string;
  usage: OpenRouterUsage;
  model: string;
}

// Grille tarifaire de gros OpenRouter (coût fournisseur brut en centimes XOF par millier de tokens)
export const OPENROUTER_Wholesale_RATES_CENTS_PER_1K: Record<string, number> = {
  'anthropic/claude-3-haiku': 5, // ~0.25$ / 1M = ~5 XOF par 1k tokens
  'anthropic/claude-3.5-sonnet': 25, // ~3.00$ / 1M = ~25 XOF par 1k tokens
  'deepseek/deepseek-chat': 2, // DeepSeek V3 : ~0.14$ / 1M = ~2 XOF par 1k tokens
  'deepseek/deepseek-r1': 8, // DeepSeek R1 : ~8 XOF par 1k tokens
  'openai/gpt-4o-mini': 4, // ~0.15$ / 1M = ~4 XOF par 1k tokens
};

/**
 * Calcule le coût brut fournisseur en centimes (XOF) selon le nombre de tokens et le modèle
 */
export function calculateTokenCost(totalTokens: number, model: string = 'anthropic/claude-3-haiku'): number {
  if (totalTokens <= 0) return 0;
  const ratePer1k = OPENROUTER_Wholesale_RATES_CENTS_PER_1K[model] ?? 5;
  const units = Math.max(1, Math.ceil(totalTokens / 1000));
  return units * ratePer1k;
}

/**
 * Client HTTP pour appeler l'API OpenRouter avec streaming ou réponse unifiée
 */
export async function callOpenRouterAPI(
  prompt: string,
  options: {
    model?: string | undefined;
    systemPrompt?: string | undefined;
    maxTokens?: number | undefined;
    temperature?: number | undefined;
  } = {},
): Promise<OpenRouterResponse> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = options.model ?? 'anthropic/claude-3-haiku';

  // Si pas de clé d'API (ex: environnement de test ou dev local non configuré), mock réaliste
  if (!apiKey || apiKey === 'mock_openrouter_key') {
    const estimatedPromptTokens = Math.max(1, Math.ceil(prompt.length / 4));
    const estimatedCompletionTokens = 150;
    const total_tokens = estimatedPromptTokens + estimatedCompletionTokens;

    return {
      text: `[OpenRouter AI - ${model}]\nObjet: Votre opportunité Dynace Global\n\nBonjour,\n\nVoici votre séquence automatisée générée avec succès pour convertir vos prospects qualifiés.`,
      usage: {
        prompt_tokens: estimatedPromptTokens,
        completion_tokens: estimatedCompletionTokens,
        total_tokens,
      },
      model,
    };
  }

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': process.env.APP_URL || 'https://syncrolum.com',
      'X-Title': 'Syncrolum CRM & Automation Engine',
    },
    body: JSON.stringify({
      model,
      messages: [
        ...(options.systemPrompt ? [{ role: 'system', content: options.systemPrompt }] : []),
        { role: 'user', content: prompt },
      ],
      max_tokens: options.maxTokens ?? 1000,
      temperature: options.temperature ?? 0.7,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    log.error('Erreur API OpenRouter', { status: response.status, body: errorText });
    throw new Error(`OpenRouter API error (${response.status}): ${errorText.slice(0, 200)}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  };

  const text = data.choices?.[0]?.message?.content ?? '';
  const usage: OpenRouterUsage = {
    prompt_tokens: data.usage?.prompt_tokens ?? Math.ceil(prompt.length / 4),
    completion_tokens: data.usage?.completion_tokens ?? Math.ceil(text.length / 4),
    total_tokens:
      data.usage?.total_tokens ??
      (Math.ceil(prompt.length / 4) + Math.ceil(text.length / 4)),
  };

  return { text, usage, model };
}

/**
 * Contrôleur de génération IA pour les sous-comptes avec Re-facturation en SaaS Mode :
 * 1. Fast-path check via Upstash Redis (0 lock sur PostgreSQL).
 * 2. Appel au modèle de langage via OpenRouter.
 * 3. Calcul du coût de gros fournisseur.
 * 4. Débit atomique dans Neon PostgreSQL avec marge x4 (75% marge brute).
 */
export async function generateEmailCopy(
  orgId: string,
  prompt: string,
  options: {
    model?: string | undefined;
    markupMultiplier?: number | undefined;
    systemPrompt?: string | undefined;
  } = {},
): Promise<string> {
  const model = options.model ?? 'anthropic/claude-3-haiku';
  const markupMultiplier = options.markupMultiplier ?? 4.0; // Standard x4

  // 1. Estimation préalable de sécurité (50 centimes) vérifiée dans Upstash Redis
  const hasFunds = await RebillingEngine.checkFunds(orgId, 50);
  if (!hasFunds) {
    throw new Error('Veuillez recharger votre portefeuille pour exécuter cette génération IA.');
  }

  // 2. Appel à l'API OpenRouter (Claude / DeepSeek)
  const aiResponse = await callOpenRouterAPI(prompt, {
    model,
    systemPrompt: options.systemPrompt,
  });

  // 3. Calcul du coût brut réel basé sur les tokens renvoyés
  const brutCost = calculateTokenCost(aiResponse.usage.total_tokens, model);

  // 4. Facturation définitive avec application de la marge x4 dans Neon PostgreSQL
  await RebillingEngine.chargeUsage({
    organizationId: orgId,
    category: 'AI_TEXT',
    providerCostCents: brutCost,
    markupMultiplier,
    description: `Génération Email IA (${aiResponse.usage.total_tokens} tokens)`,
    metadata: {
      provider: 'openrouter',
      model,
      tokens: aiResponse.usage.total_tokens,
      prompt_tokens: aiResponse.usage.prompt_tokens,
      completion_tokens: aiResponse.usage.completion_tokens,
    },
  });

  return aiResponse.text;
}
