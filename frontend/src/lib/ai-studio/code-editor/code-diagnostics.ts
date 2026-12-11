/**
 * SYNCROLUM AI STUDIO — Code Diagnostics
 * Analyse statique légère côté client/serveur sans exécution.
 * Détecte les erreurs courantes : balises non fermées, syntaxe JSON/JS, références manquantes.
 */

import { normalizeFilePath } from './file-validator';

export interface CodeDiagnostic {
  file: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  line?: number | undefined;
  column?: number | undefined;
  ruleId: string;
}

const VOID_HTML_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

/**
 * Analyse statique d'un fichier source et produit une liste de diagnostics ordonnée
 */
export function diagnoseCode(
  file: { path: string; content: string },
  allProjectFiles: Array<{ path: string }> = [],
): CodeDiagnostic[] {
  const diagnostics: CodeDiagnostic[] = [];
  const normalizedPath = normalizeFilePath(file.path);
  const content = file.content || '';
  const lines = content.split('\n');

  // 1. Diagnostics spécifiques au JSON
  if (normalizedPath.endsWith('.json')) {
    try {
      JSON.parse(content);
    } catch (err: any) {
      let line = 1;
      let column = 1;
      const posMatch = err.message.match(/at position (\d+)/i);
      if (posMatch && posMatch[1]) {
        const pos = parseInt(posMatch[1], 10);
        let curr = 0;
        for (let i = 0; i < lines.length; i++) {
          const lLen = (lines[i]?.length ?? 0) + 1;
          if (curr + lLen > pos) {
            line = i + 1;
            column = pos - curr + 1;
            break;
          }
          curr += lLen;
        }
      }
      diagnostics.push({
        file: normalizedPath,
        severity: 'error',
        message: `Erreur de syntaxe JSON : ${err.message}`,
        line,
        column,
        ruleId: 'json-syntax-error',
      });
    }
    return diagnostics;
  }

  // 2. Diagnostics spécifiques au HTML
  if (normalizedPath.endsWith('.html') || normalizedPath.endsWith('.htm')) {
    diagnoseHtml(normalizedPath, content, lines, allProjectFiles, diagnostics);
  }

  // 3. Diagnostics spécifiques au CSS
  if (normalizedPath.endsWith('.css')) {
    diagnoseCss(normalizedPath, content, lines, diagnostics);
  }

  // 4. Diagnostics spécifiques au JavaScript / TypeScript
  if (normalizedPath.endsWith('.js') || normalizedPath.endsWith('.ts')) {
    diagnoseJs(normalizedPath, content, lines, diagnostics);
  }

  return diagnostics;
}

/**
 * Diagnostics HTML
 */
function diagnoseHtml(
  path: string,
  content: string,
  lines: string[],
  allProjectFiles: Array<{ path: string }>,
  diagnostics: CodeDiagnostic[],
) {
  // Vérifier balises script ou style non fermées
  const openScripts = (content.match(/<script\b[^>]*>/gi) || []).length;
  const closeScripts = (content.match(/<\/script>/gi) || []).length;
  if (openScripts > closeScripts) {
    diagnostics.push({
      file: path,
      severity: 'error',
      message: `Balise <script> non fermée détectée (${openScripts} ouvertes, ${closeScripts} fermées).`,
      ruleId: 'html-unclosed-script',
    });
  }

  const openStyles = (content.match(/<style\b[^>]*>/gi) || []).length;
  const closeStyles = (content.match(/<\/style>/gi) || []).length;
  if (openStyles > closeStyles) {
    diagnostics.push({
      file: path,
      severity: 'error',
      message: `Balise <style> non fermée détectée (${openStyles} ouvertes, ${closeStyles} fermées).`,
      ruleId: 'html-unclosed-style',
    });
  }

  // Vérifier les références locales manquantes (href="styles/main.css", src="scripts/app.js")
  if (allProjectFiles.length > 0) {
    const existingPaths = new Set(
      allProjectFiles.map((f) => normalizeFilePath(f.path).toLowerCase()),
    );

    lines.forEach((lineText, idx) => {
      // Regex pour href="..." et src="..."
      const refRegex = /(?:href|src)=["']([^"']+)["']/g;
      let match: RegExpExecArray | null;

      while ((match = refRegex.exec(lineText)) !== null) {
        const refUrl = match[1];
        if (!refUrl) continue;

        // Ignorer les URLs externes, anchors, tel/mailto, data URIs
        if (
          refUrl.startsWith('http://') ||
          refUrl.startsWith('https://') ||
          refUrl.startsWith('//') ||
          refUrl.startsWith('#') ||
          refUrl.startsWith('mailto:') ||
          refUrl.startsWith('tel:') ||
          refUrl.startsWith('data:')
        ) {
          continue;
        }

        const cleanRef = normalizeFilePath(refUrl.split('?')[0]?.split('#')[0] || '').toLowerCase();
        if (cleanRef && !existingPaths.has(cleanRef)) {
          diagnostics.push({
            file: path,
            severity: 'warning',
            message: `Référence locale introuvable dans le projet : "${refUrl}".`,
            line: idx + 1,
            column: match.index + 1,
            ruleId: 'missing-local-asset',
          });
        }
      }
    });
  }

  // Vérification basique des balises orphelines courantes
  const commonTags = ['div', 'section', 'main', 'article', 'header', 'footer', 'form', 'nav'];
  for (const tag of commonTags) {
    const openRegex = new RegExp(`<${tag}\\b[^>]*>`, 'gi');
    const closeRegex = new RegExp(`</${tag}>`, 'gi');
    const openCount = (content.match(openRegex) || []).length;
    const closeCount = (content.match(closeRegex) || []).length;

    if (openCount > closeCount) {
      diagnostics.push({
        file: path,
        severity: 'warning',
        message: `Possible balise <${tag}> non fermée (${openCount} ouvertes pour ${closeCount} fermées).`,
        ruleId: 'html-unclosed-tag',
      });
    }
  }
}

/**
 * Diagnostics CSS
 */
function diagnoseCss(
  path: string,
  content: string,
  lines: string[],
  diagnostics: CodeDiagnostic[],
) {
  let openBraces = 0;
  lines.forEach((lineText, idx) => {
    // Ignorer commentaires simples
    const clean = lineText.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const char of clean) {
      if (char === '{') openBraces++;
      if (char === '}') openBraces--;
      if (openBraces < 0) {
        diagnostics.push({
          file: path,
          severity: 'error',
          message: 'Accolade fermante "}" inattendue sans accolade ouvrante.',
          line: idx + 1,
          ruleId: 'css-unexpected-brace',
        });
        openBraces = 0;
      }
    }
  });

  if (openBraces > 0) {
    diagnostics.push({
      file: path,
      severity: 'error',
      message: `${openBraces} accolade(s) ouvrante(s) "{" non fermée(s) dans la feuille de style.`,
      ruleId: 'css-unclosed-brace',
    });
  }
}

/**
 * Diagnostics JS
 */
function diagnoseJs(path: string, content: string, lines: string[], diagnostics: CodeDiagnostic[]) {
  let openParen = 0;
  let openBrace = 0;
  let openBracket = 0;

  // Simple balance check
  lines.forEach((lineText, idx) => {
    const clean = lineText.replace(/\/\/.*/, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const char of clean) {
      if (char === '(') openParen++;
      else if (char === ')') openParen--;
      else if (char === '{') openBrace++;
      else if (char === '}') openBrace--;
      else if (char === '[') openBracket++;
      else if (char === ']') openBracket--;
    }
  });

  if (openParen !== 0) {
    diagnostics.push({
      file: path,
      severity: 'error',
      message: `Parenthèses non équilibrées (${Math.abs(openParen)} ${openParen > 0 ? 'manquante(s)' : 'en trop'}).`,
      ruleId: 'js-unbalanced-parens',
    });
  }
  if (openBrace !== 0) {
    diagnostics.push({
      file: path,
      severity: 'error',
      message: `Accolades non équilibrées (${Math.abs(openBrace)} ${openBrace > 0 ? 'manquante(s)' : 'en trop'}).`,
      ruleId: 'js-unbalanced-braces',
    });
  }
  if (openBracket !== 0) {
    diagnostics.push({
      file: path,
      severity: 'error',
      message: `Crochets non équilibrés (${Math.abs(openBracket)} ${openBracket > 0 ? 'manquante(s)' : 'en trop'}).`,
      ruleId: 'js-unbalanced-brackets',
    });
  }
}
