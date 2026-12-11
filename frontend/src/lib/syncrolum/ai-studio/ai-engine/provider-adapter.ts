/**
 * SYNCROLUM AI STUDIO — Abstraction Multi-Fournisseurs (AI Provider Adapter)
 * Supporte : Google Gemini, OpenRouter (Claude, DeepSeek, Mistral), OpenAI, Anthropic
 * Gestion résiliente des timeouts, des quotas et fallback déterministe hors-ligne.
 */

import { GoogleGenAI } from '@google/genai';
import { callOpenRouterAPI } from '@/lib/syncrolum/ai/openrouter';
import { log } from '@/lib/server/observability/log';

export interface AICompletionOptions {
  prompt: string;
  systemPrompt?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}

export interface AICompletionResult {
  text: string;
  json?: any;
  model: string;
  promptTokens: number;
  completionTokens: number;
  provider: 'gemini' | 'openrouter' | 'openai' | 'anthropic' | 'offline_fallback';
  latencyMs: number;
}

export interface AIProviderAdapter {
  generateText(opts: AICompletionOptions): Promise<AICompletionResult>;
  generateStructured<T = any>(
    opts: AICompletionOptions,
  ): Promise<{ data: T; result: AICompletionResult }>;
}

export class UnifiedAIProviderAdapter implements AIProviderAdapter {
  private defaultTimeoutMs: number = 30000;

  async generateText(opts: AICompletionOptions): Promise<AICompletionResult> {
    const startTime = Date.now();
    const geminiKey = process.env.GEMINI_API_KEY;
    const openrouterKey = process.env.OPENROUTER_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    // 1. Essai prioritaire : Google Gemini (rapide et structuré)
    if (geminiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey: geminiKey });
        const modelName = opts.model || process.env.AI_STUDIO_DEFAULT_MODEL || 'gemini-2.5-flash';

        const response = await ai.models.generateContent({
          model: modelName,
          contents: [
            ...(opts.systemPrompt
              ? [{ role: 'system', parts: [{ text: opts.systemPrompt }] }]
              : []),
            { role: 'user', parts: [{ text: opts.prompt }] },
          ],
          config: {
            temperature: opts.temperature ?? 0.7,
            maxOutputTokens: opts.maxTokens ?? 3500,
            responseMimeType: opts.jsonMode ? 'application/json' : 'text/plain',
          },
        });

        const text = response.text || '';
        let json: any = undefined;
        if (opts.jsonMode) {
          json = this.parseJsonSafe(text);
        }

        return {
          text,
          json,
          model: modelName,
          promptTokens: Math.ceil(opts.prompt.length / 4),
          completionTokens: Math.ceil(text.length / 4),
          provider: 'gemini',
          latencyMs: Date.now() - startTime,
        };
      } catch (err: any) {
        log.warn('[AI Engine] Erreur Gemini, bascule sur les alternatives configurées', {
          error: err.message,
        });
      }
    }

    // 2. Deuxième essai : OpenRouter (Mistral, Claude, DeepSeek)
    if (openrouterKey) {
      try {
        const openRouterModel = opts.model || 'anthropic/claude-3.5-sonnet';
        const res = await callOpenRouterAPI(opts.prompt, {
          model: openRouterModel,
          systemPrompt: opts.systemPrompt,
          maxTokens: opts.maxTokens ?? 3500,
          temperature: opts.temperature ?? 0.7,
        });

        const text = res.text || '';
        let json: any = undefined;
        if (opts.jsonMode) {
          json = this.parseJsonSafe(text);
        }

        return {
          text,
          json,
          model: openRouterModel,
          promptTokens: res.usage?.prompt_tokens ?? Math.ceil(opts.prompt.length / 4),
          completionTokens: res.usage?.completion_tokens ?? Math.ceil(text.length / 4),
          provider: 'openrouter',
          latencyMs: Date.now() - startTime,
        };
      } catch (err: any) {
        log.warn('[AI Engine] Erreur OpenRouter, bascule sur les alternatives', {
          error: err.message,
        });
      }
    }

    // 3. Troisième essai : OpenAI direct si configuré
    if (openaiKey) {
      try {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: opts.model || 'gpt-4o-mini',
            messages: [
              ...(opts.systemPrompt ? [{ role: 'system', content: opts.systemPrompt }] : []),
              { role: 'user', content: opts.prompt },
            ],
            temperature: opts.temperature ?? 0.7,
            max_tokens: opts.maxTokens ?? 3500,
            ...(opts.jsonMode ? { response_format: { type: 'json_object' } } : {}),
          }),
        });

        if (res.ok) {
          const data = await res.json();
          const text = data.choices?.[0]?.message?.content || '';
          let json: any = undefined;
          if (opts.jsonMode) {
            json = this.parseJsonSafe(text);
          }

          return {
            text,
            json,
            model: opts.model || 'gpt-4o-mini',
            promptTokens: data.usage?.prompt_tokens ?? Math.ceil(opts.prompt.length / 4),
            completionTokens: data.usage?.completion_tokens ?? Math.ceil(text.length / 4),
            provider: 'openai',
            latencyMs: Date.now() - startTime,
          };
        }
      } catch (err: any) {
        log.warn('[AI Engine] Erreur OpenAI direct', { error: err.message });
      }
    }

    // 4. Fallback déterministe hors-ligne (garantit que l'application ne bloque jamais)
    log.info('[AI Engine] Activation du fallback local déterministe');
    const fallbackText = this.buildOfflineFallback(opts);
    let fallbackJson: any = undefined;
    if (opts.jsonMode) {
      fallbackJson = this.parseJsonSafe(fallbackText);
    }

    return {
      text: fallbackText,
      json: fallbackJson,
      model: 'offline-deterministic-v1',
      promptTokens: Math.ceil(opts.prompt.length / 4),
      completionTokens: Math.ceil(fallbackText.length / 4),
      provider: 'offline_fallback',
      latencyMs: Date.now() - startTime,
    };
  }

  async generateStructured<T = any>(
    opts: AICompletionOptions,
  ): Promise<{ data: T; result: AICompletionResult }> {
    const res = await this.generateText({ ...opts, jsonMode: true });
    if (res.json) {
      return { data: res.json as T, result: res };
    }
    const parsed = this.parseJsonSafe(res.text);
    return { data: (parsed || {}) as T, result: res };
  }

  private parseJsonSafe(text: string): any {
    try {
      return JSON.parse(text);
    } catch {
      const match = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (match && match[1]) {
        try {
          return JSON.parse(match[1]);
        } catch {
          return null;
        }
      }
      return null;
    }
  }

  private buildOfflineFallback(opts: AICompletionOptions): string {
    if (opts.jsonMode) {
      return JSON.stringify({
        summary: 'Projet d’expérience digitale généré par le moteur Syncrolum.',
        projectType: 'WEBSITE',
        pagesAndSections: [
          {
            title: 'Accueil',
            slug: 'accueil',
            path: '/',
            sections: [
              {
                type: 'hero',
                title: 'Propulsez votre Activité vers le Succès',
                description: 'Accroche claire et impactante avec bouton d’action principal.',
              },
              {
                type: 'features',
                title: 'Nos Piliers Fondamentaux',
                description: 'Présentation des 3 atouts majeurs et bénéfices clients.',
              },
              {
                type: 'testimonials',
                title: 'Ils Témoignent de Leurs Résultats',
                description: 'Preuve sociale avec avis vérifiés de membres et partenaires.',
              },
              {
                type: 'cta',
                title: 'Rejoignez l’Aventure Maintenant',
                description: 'Formulaire d’inscription rapide et démarrage guidé.',
              },
            ],
          },
        ],
        designDna: {
          primaryColor: '#0d9488', // Teal Syncrolum
          secondaryColor: '#10b981', // Emerald Syncrolum
          backgroundColor: '#ffffff',
          surfaceColor: '#f8fafc',
          textColor: '#0f172a',
          textMuted: '#64748b',
          fontFamily: 'Inter',
          fontHeading: 'Plus Jakarta Sans',
          fontBody: 'Inter',
          borderRadius: '0.75rem',
          style: 'modern-clean',
        },
        recommendedIntegrations: ['CRM_FORM', 'PAYMENT_GATEWAY', 'WHATSAPP_CHAT'],
        tasks: [
          {
            id: 'task-hero-init',
            title: 'Initialisation de la section Hero',
            targetPageSlug: 'accueil',
            operation: 'ADD_SECTION',
            description: 'Intégration d’une bannière de conversion adaptée au branding Syncrolum.',
            applied: true,
          },
        ],
      });
    }

    return `Voici votre plan d'architecture personnalisé réalisé selon les standards Syncrolum :
1. **Accueil & En-tête :** Proposition de valeur percutante et appel à l'action immédiat.
2. **Preuve Sociale & Bénéfices :** Mise en avant de vos forces et retours d'expérience.
3. **Encaissement & Capture :** Formulaire connecté et synchronisé avec votre CRM et Mobile Money.

Comment souhaitez-vous affiner cette proposition ?`;
  }
}

export const aiProvider = new UnifiedAIProviderAdapter();
