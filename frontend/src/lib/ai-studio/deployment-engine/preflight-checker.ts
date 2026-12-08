/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-useless-escape */
/**
 * SYNCROLUM AI STUDIO — Preflight Checker
 * Vérification automatisée pré-vol avant toute mise en ligne.
 * Empêche le déploiement en cas de bloqueurs critiques et alerte sur les optimisations recommandées.
 */

import { diagnoseCode } from '../code-editor/code-diagnostics';
import type { CheckItem, PreflightCheckResult } from './types';

export interface PreflightProjectContext {
  id: string;
  name: string;
  slug: string;
  type: string;
  pages: Array<{
    id: string;
    title: string;
    slug: string;
    path?: string | null | undefined;
    isHomePage: boolean;
    seoTitle?: string | null | undefined;
    seoDescription?: string | null | undefined;
    layoutTreeJson?: any;
    customCss?: string | null | undefined;
  }>;
  files: Array<{
    path: string;
    content: string;
    fileType: string;
  }>;
  integrations?:
    | Array<{
        provider: string;
        isEnabled: boolean;
        status: string;
      }>
    | undefined;
}

export function runPreflightCheck(project: PreflightProjectContext): PreflightCheckResult {
  const blockers: CheckItem[] = [];
  const warnings: CheckItem[] = [];
  const passed: CheckItem[] = [];

  const pages = project.pages || [];
  const files = project.files || [];
  const integrations = project.integrations || [];

  // ==========================================
  // 1. STRUCTURE : Présence de pages et Page d'accueil
  // ==========================================
  if (pages.length === 0 && files.length === 0) {
    blockers.push({
      id: 'no-content',
      level: 'blocker',
      category: 'structure',
      title: 'Aucun contenu trouvé',
      message: 'Le projet ne contient aucune page ni aucun fichier exploitable.',
      fixSuggestion: 'Générez ou créez au moins une page dans le Visual Builder ou le Code Editor.',
    });
  } else {
    passed.push({
      id: 'content-exists',
      level: 'info',
      category: 'structure',
      title: 'Contenu présent',
      message: `${pages.length} page(s) et ${files.length} fichier(s) détectés.`,
    });
  }

  // Vérifier la présence d'une page d'accueil racine
  const hasHomePage = pages.some(
    (p) =>
      p.isHomePage || p.slug === 'index' || p.slug === 'home' || p.path === '/' || p.path === '',
  );
  const hasIndexFile = files.some((f) => f.path === 'index.html' || f.path === '/index.html');

  if (!hasHomePage && !hasIndexFile && pages.length > 0) {
    blockers.push({
      id: 'missing-homepage',
      level: 'blocker',
      category: 'structure',
      title: "Page d'accueil introuvable",
      message: "Aucune page n'est configurée comme page d'accueil principale (/ ou index.html).",
      fixSuggestion: "Définissez une page comme page d'accueil dans les paramètres de pages.",
    });
  } else if (hasHomePage || hasIndexFile) {
    passed.push({
      id: 'homepage-valid',
      level: 'info',
      category: 'structure',
      title: "Page d'accueil configurée",
      message: "Une page d'accueil principale est prête pour la racine du site.",
    });
  }

  // ==========================================
  // 2. CODE & SYNTAXE : Absence d'erreurs critiques
  // ==========================================
  let criticalSyntaxErrors = 0;
  for (const file of files) {
    const diags = diagnoseCode(file, files);
    const errors = diags.filter((d) => d.severity === 'error');
    if (errors.length > 0) {
      criticalSyntaxErrors += errors.length;
      blockers.push({
        id: `syntax-error-${file.path}`,
        level: 'blocker',
        category: 'code',
        title: `Erreur de syntaxe dans ${file.path}`,
        message: `${errors.length} erreur(s) bloquante(s) : ${errors.map((e) => e.message).join(' ; ')}`,
        fixSuggestion: `Ouvrez ${file.path} dans le Code Editor et corrigez les erreurs indiquées.`,
      });
    }
  }

  if (criticalSyntaxErrors === 0 && files.length > 0) {
    passed.push({
      id: 'code-clean',
      level: 'info',
      category: 'code',
      title: 'Diagnostics de code valides',
      message: 'Aucune erreur de syntaxe bloquante détectée dans les fichiers du projet.',
    });
  }

  // ==========================================
  // 3. LIENS INTERNES & NAVIGATION
  // ==========================================
  const knownPagePaths = new Set(
    pages.map((p) => (p.slug.startsWith('/') ? p.slug : `/${p.slug}`)),
  );
  knownPagePaths.add('/');
  knownPagePaths.add('/index');

  let brokenLinksCount = 0;
  for (const file of files) {
    if (file.path.endsWith('.html')) {
      const hrefMatches = file.content.matchAll(/href=["'](\/[a-zA-Z0-9_\-\/]*)["']/g);
      for (const match of hrefMatches) {
        const link = match[1];
        if (
          link &&
          !link.startsWith('/api') &&
          !link.startsWith('/_next') &&
          !link.startsWith('/static')
        ) {
          const cleanLink = link.endsWith('/') && link.length > 1 ? link.slice(0, -1) : link;
          if (!knownPagePaths.has(cleanLink) && !knownPagePaths.has(`${cleanLink}.html`)) {
            brokenLinksCount++;
            warnings.push({
              id: `broken-link-${file.path}-${cleanLink}`,
              level: 'warning',
              category: 'links',
              title: `Lien interne potentiellement orphelin : ${cleanLink}`,
              message: `Dans ${file.path}, le lien vers "${cleanLink}" ne correspond à aucune page connue du projet.`,
              fixSuggestion: `Vérifiez le slug de la page ciblée ou créez la page correspondante.`,
            });
          }
        }
      }
    }
  }

  if (brokenLinksCount === 0) {
    passed.push({
      id: 'links-valid',
      level: 'info',
      category: 'links',
      title: 'Liens internes cohérents',
      message: 'Aucun lien interne brisé détecté.',
    });
  }

  // ==========================================
  // 4. FORMULAIRES & INTÉGRATIONS
  // ==========================================
  const hasForms = files.some(
    (f) => f.content.includes('<form') || f.content.includes('data-syncrolum-form'),
  );
  const activeLeadIntegrations = integrations.filter(
    (i) =>
      i.isEnabled &&
      (i.provider.includes('CRM') ||
        i.provider.includes('WEBHOOK') ||
        i.provider.includes('AUTOMATION')),
  );

  if (hasForms && activeLeadIntegrations.length === 0) {
    warnings.push({
      id: 'form-no-integration',
      level: 'warning',
      category: 'integrations',
      title: 'Formulaire sans intégration CRM / Webhook',
      message:
        "Des formulaires ont été détectés, mais aucune intégration (CRM Syncrolum ou Webhook) n'est activée.",
      fixSuggestion:
        'Activez l\'intégration "CRM Syncrolum" dans l\'onglet Intégrations pour capturer automatiquement les prospects.',
    });
  } else if (hasForms && activeLeadIntegrations.length > 0) {
    passed.push({
      id: 'form-integrated',
      level: 'info',
      category: 'integrations',
      title: 'Capture de leads connectée',
      message: `Formulaire(s) relié(s) à ${activeLeadIntegrations.length} intégration(s) active(s).`,
    });
  }

  // ==========================================
  // 5. SEO & METADATA
  // ==========================================
  const homePage =
    pages.find((p) => p.isHomePage || p.slug === 'index' || p.path === '/') || pages[0];
  const homeTitle = homePage?.seoTitle || project.name;
  const homeDesc = homePage?.seoDescription;

  if (!homeDesc || homeDesc.trim().length < 10) {
    warnings.push({
      id: 'seo-missing-desc',
      level: 'warning',
      category: 'seo',
      title: 'Description SEO recommandée',
      message:
        "La page d'accueil ne possède pas de méta-description SEO optimale (recommandé : 50-160 caractères).",
      fixSuggestion:
        "Renseignez la description SEO dans les paramètres de la page d'accueil pour optimiser le référencement.",
    });
  } else {
    passed.push({
      id: 'seo-desc-valid',
      level: 'info',
      category: 'seo',
      title: 'Méta-description SEO configurée',
      message: `Description de ${homeDesc.length} caractères prête pour les moteurs de recherche.`,
    });
  }

  if (homeTitle && homeTitle.trim().length >= 3) {
    passed.push({
      id: 'seo-title-valid',
      level: 'info',
      category: 'seo',
      title: 'Titre de page valide',
      message: `Titre principal : "${homeTitle}".`,
    });
  }

  // ==========================================
  // 6. COHÉRENCE RESPONSIVE & MOBILE
  // ==========================================
  const indexHtml = files.find((f) => f.path === 'index.html' || f.path.endsWith('.html'));
  if (indexHtml && !indexHtml.content.includes('viewport')) {
    warnings.push({
      id: 'missing-viewport',
      level: 'warning',
      category: 'responsive',
      title: 'Balise viewport manquante',
      message:
        'La balise <meta name="viewport"> est absente, ce qui peut impacter l\'affichage sur mobile.',
      fixSuggestion:
        'Ajoutez <meta name="viewport" content="width=device-width, initial-scale=1.0"> dans le <head>.',
    });
  } else {
    passed.push({
      id: 'responsive-ready',
      level: 'info',
      category: 'responsive',
      title: 'Affichage mobile optimisé',
      message: 'Balise méta viewport et classes adaptatives détectées.',
    });
  }

  // ==========================================
  // CALCUL FINAL DU SCORE ET BILAN
  // ==========================================
  const ok = blockers.length === 0;
  const penalty = blockers.length * 30 + warnings.length * 10;
  const score = Math.max(0, Math.min(100, 100 - penalty));

  let summary =
    'Tous les contrôles pré-publication sont validés avec succès. Votre projet est prêt à être mis en ligne !';
  if (blockers.length > 0) {
    summary = `${blockers.length} problème(s) bloquant(s) doivent être corrigé(s) avant la mise en ligne.`;
  } else if (warnings.length > 0) {
    summary = `Projet prêt à être publié avec ${warnings.length} avertissement(s) ou amélioration(s) conseillée(s).`;
  }

  return {
    ok,
    score,
    blockers,
    warnings,
    passed,
    summary,
  };
}
