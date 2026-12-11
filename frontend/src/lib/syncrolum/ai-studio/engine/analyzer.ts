/**
 * SYNCROLUM AI STUDIO — Analyseur Sémantique de Prompts
 * Décompose le besoin utilisateur en structure de pages, identité visuelle et intégrations
 */

import { generateAiCompletion } from './provider';
import type { AiPromptAnalysis, DesignDna, ProjectType } from '../types';

export const SYNCROLUM_DEFAULT_DESIGN_DNA: DesignDna = {
  primaryColor: '#0d9488', // Teal-600
  secondaryColor: '#10b981', // Emerald-500
  backgroundColor: '#ffffff',
  surfaceColor: '#f8fafc',
  textColor: '#0f172a',
  textMuted: '#64748b',
  fontFamily: 'Inter, sans-serif',
  borderRadius: '0.75rem',
  style: 'modern-clean',
};

export async function analyzePrompt(
  prompt: string,
  preferredType?: ProjectType,
): Promise<AiPromptAnalysis> {
  const systemPrompt = `Tu es l'analyste principal de SYNCROLUM AI STUDIO.
Ton rôle est d'analyser la description d'un projet web/applicatif et d'en déduire une architecture précise, moderne et conforme au branding Syncrolum (Teal / Vert & Blanc, moderne et épuré).
Règles :
1. Langue : Français obligatoire.
2. Identité visuelle : Palette stricte vert/teal (#0d9488, #10b981), fonds blancs (#ffffff), surfaces douces (#f8fafc). ZÉRO violet, zéro indigo.
3. Proposer entre 1 et 5 pages pertinentes.
4. Réponds UNIQUEMENT par un JSON valide respectant la structure demandée.`;

  const userPrompt = `Analyse le projet suivant :
"${prompt}"
${preferredType ? `Type souhaité par l'utilisateur : ${preferredType}` : ''}

Retourne ce format JSON exact :
{
  "projectType": "WEBSITE" | "LANDING_PAGE" | "FUNNEL" | "WEB_APP" | "MEMBERSHIP_PORTAL",
  "suggestedName": "Nom percutant",
  "tagline": "Slogan ou proposition de valeur",
  "summary": "Résumé en 2 phrases",
  "designDna": {
    "primaryColor": "#0d9488",
    "secondaryColor": "#10b981",
    "backgroundColor": "#ffffff",
    "surfaceColor": "#f8fafc",
    "textColor": "#0f172a",
    "textMuted": "#64748b",
    "fontFamily": "Inter, sans-serif",
    "borderRadius": "0.75rem",
    "style": "modern-clean"
  },
  "pages": [
    {
      "title": "Accueil",
      "slug": "index",
      "isHomePage": true,
      "sections": ["hero", "features", "testimonials", "cta", "footer"]
    }
  ],
  "recommendedIntegrations": ["CRM_FORM", "PAYMENT_GATEWAY", "WHATSAPP_CHAT"],
  "estimatedCredits": 5
}`;

  const res = await generateAiCompletion({
    systemPrompt,
    prompt: userPrompt,
    jsonMode: true,
  });

  if (res.json && res.json.suggestedName) {
    const analysis = res.json as AiPromptAnalysis;
    // Forcer la palette Syncrolum
    analysis.designDna.primaryColor = '#0d9488';
    analysis.designDna.secondaryColor = '#10b981';
    return analysis;
  }

  // Fallback heuristique intelligent si IA hors ligne
  const lower = prompt.toLowerCase();
  let detectedType: ProjectType = preferredType || 'WEBSITE';
  if (lower.includes('tunnel') || lower.includes('capture') || lower.includes('prospect')) {
    detectedType = 'FUNNEL';
  } else if (
    lower.includes('landing') ||
    lower.includes('page de vente') ||
    lower.includes('one page')
  ) {
    detectedType = 'LANDING_PAGE';
  } else if (
    lower.includes('formation') ||
    lower.includes('cours') ||
    lower.includes('membre') ||
    lower.includes('académie')
  ) {
    detectedType = 'MEMBERSHIP_PORTAL';
  } else if (
    lower.includes('application') ||
    lower.includes('saas') ||
    lower.includes('outil') ||
    lower.includes('calculateur')
  ) {
    detectedType = 'WEB_APP';
  }

  const cleanTitle =
    prompt
      .slice(0, 40)
      .replace(/[^a-zA-Z0-9\sàâéèêîôùûç-]/g, '')
      .trim() || 'Mon Projet Digital';

  return {
    projectType: detectedType,
    suggestedName: cleanTitle,
    tagline: 'Solution digitale conçue sur-mesure avec Syncrolum AI Studio',
    summary: `Projet de type ${detectedType} généré selon vos directives pour maximiser la conversion et l'engagement client.`,
    designDna: SYNCROLUM_DEFAULT_DESIGN_DNA,
    pages: [
      {
        title: 'Accueil',
        slug: 'index',
        isHomePage: true,
        sections: ['hero', 'features', 'pricing', 'testimonials', 'cta', 'footer'],
      },
      ...(detectedType === 'WEBSITE'
        ? [
            {
              title: 'À propos & Contact',
              slug: 'contact',
              isHomePage: false,
              sections: ['hero', 'form', 'faq', 'footer'],
            },
          ]
        : []),
    ],
    recommendedIntegrations: ['CRM_FORM', 'PAYMENT_GATEWAY', 'WHATSAPP_CHAT'],
    estimatedCredits: 5,
  };
}
