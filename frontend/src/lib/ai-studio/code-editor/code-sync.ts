/**
 * SYNCROLUM AI STUDIO — Code Sync & Formatter
 * Synchronisation du code, formateur universel léger et calcul de diff.
 */

import { VersionManager } from '@/lib/ai-studio/creation-engine/version-manager';
import { prisma } from '@/lib/server/prisma';
import { normalizeFilePath } from './file-validator';

export interface CodeDiffLine {
  type: 'added' | 'removed' | 'unchanged';
  content: string;
  oldLineNumber?: number | undefined;
  newLineNumber?: number | undefined;
}

/**
 * Formate proprement le code source selon son type de fichier
 */
export function formatCode(content: string, language: string): string {
  if (!content) return '';

  const lang = language.toLowerCase();

  // 1. Formatage JSON
  if (lang === 'json') {
    try {
      const parsed = JSON.parse(content);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return content;
    }
  }

  // 2. Formatage basique ligne par ligne (HTML, CSS, JS)
  const lines = content.split('\n');
  const formatted: string[] = [];
  let indentLevel = 0;
  const indentStr = '  '; // 2 espaces

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i]?.trim() ?? '';
    if (!rawLine) {
      formatted.push('');
      continue;
    }

    // Réduction de l'indentation si la ligne commence par une fermeture
    if (
      rawLine.startsWith('}') ||
      rawLine.startsWith(']') ||
      rawLine.startsWith('</') ||
      rawLine.startsWith(');')
    ) {
      indentLevel = Math.max(0, indentLevel - 1);
    }

    formatted.push(`${indentStr.repeat(indentLevel)}${rawLine}`);

    // Augmentation de l'indentation si la ligne se termine par une ouverture
    if (
      rawLine.endsWith('{') ||
      rawLine.endsWith('[') ||
      (rawLine.startsWith('<') &&
        !rawLine.startsWith('<!') &&
        !rawLine.startsWith('<?') &&
        !rawLine.endsWith('/>') &&
        !rawLine.includes('</') &&
        rawLine.endsWith('>'))
    ) {
      indentLevel++;
    }
  }

  return formatted.join('\n');
}

/**
 * Calcule un diff ligne par ligne entre l'ancien et le nouveau code
 */
export function computeCodeDiff(oldCode: string, newCode: string): CodeDiffLine[] {
  const oldLines = oldCode.split('\n');
  const newLines = newCode.split('\n');
  const diff: CodeDiffLine[] = [];

  const maxLen = Math.max(oldLines.length, newLines.length);

  let oldIdx = 0;
  let newIdx = 0;

  while (oldIdx < oldLines.length || newIdx < newLines.length) {
    const oLine = oldLines[oldIdx];
    const nLine = newLines[newIdx];

    if (oLine === nLine) {
      diff.push({
        type: 'unchanged',
        content: oLine ?? '',
        oldLineNumber: oldIdx + 1,
        newLineNumber: newIdx + 1,
      });
      oldIdx++;
      newIdx++;
    } else if (
      oLine !== undefined &&
      (nLine === undefined || !newLines.slice(newIdx).includes(oLine))
    ) {
      diff.push({
        type: 'removed',
        content: oLine,
        oldLineNumber: oldIdx + 1,
      });
      oldIdx++;
    } else if (nLine !== undefined) {
      diff.push({
        type: 'added',
        content: nLine,
        newLineNumber: newIdx + 1,
      });
      newIdx++;
    }
  }

  return diff;
}

/**
 * Crée un instantané de version lors d'une modification manuelle de code importante
 */
export async function createCodeChangeSnapshot(
  projectId: string,
  filePath: string,
  message?: string,
): Promise<void> {
  const normalized = normalizeFilePath(filePath);
  const commitMsg = message || `Modification du code source : ${normalized}`;
  await VersionManager.createVersionSnapshot(projectId, {
    commitMessage: commitMsg,
    label: 'CODE_EDITOR',
  });
}
