/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-control-regex */
/**
 * SYNCROLUM AI STUDIO — File Validator
 * Sécurité, validation stricte et normalisation des chemins de fichiers.
 * Bloque tout path traversal et restreint les extensions autorisées.
 */

export const ALLOWED_EXTENSIONS = [
  '.html',
  '.htm',
  '.css',
  '.js',
  '.ts',
  '.jsx',
  '.tsx',
  '.json',
  '.svg',
  '.md',
] as const;

export const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 Mo max par fichier

export interface FileValidationResult {
  valid: boolean;
  error?: string | undefined;
  normalizedPath?: string | undefined;
  language?: string | undefined;
  fileType?: string | undefined;
}

/**
 * Normalise un chemin de fichier pour le projet AI Studio
 * Ex: "/scripts//app.js" -> "scripts/app.js", "styles\main.css" -> "styles/main.css"
 */
export function normalizeFilePath(rawPath: string): string {
  if (!rawPath) return '';
  return rawPath
    .replace(/\\/g, '/') // Remplacer les antislashs Windows par des slashs
    .replace(/\/+/g, '/') // Éliminer les doubles slashs
    .replace(/^\//, '') // Supprimer le slash de tête
    .trim();
}

/**
 * Détecte le langage de programmation à partir de l'extension
 */
export function detectLanguageFromPath(filePath: string): string {
  const normalized = normalizeFilePath(filePath).toLowerCase();
  if (normalized.endsWith('.html') || normalized.endsWith('.htm')) return 'html';
  if (normalized.endsWith('.css')) return 'css';
  if (normalized.endsWith('.js') || normalized.endsWith('.jsx')) return 'javascript';
  if (normalized.endsWith('.ts') || normalized.endsWith('.tsx')) return 'typescript';
  if (normalized.endsWith('.json')) return 'json';
  if (normalized.endsWith('.svg')) return 'svg';
  if (normalized.endsWith('.md')) return 'markdown';
  return 'plaintext';
}

/**
 * Détecte le type de fichier court
 */
export function detectFileTypeFromPath(filePath: string): string {
  const lang = detectLanguageFromPath(filePath);
  if (lang === 'javascript') return 'js';
  if (lang === 'typescript') return 'ts';
  return lang;
}

/**
 * Valide rigoureusement un chemin de fichier :
 * - Aucun path traversal (../, ..\, /.., ./..)
 * - Pas de lettre de lecteur (C:, D:)
 * - Extension autorisée
 * - Longueur maximale raisonnable (200 car.)
 */
export function validateFilePath(rawPath: string): FileValidationResult {
  if (!rawPath || typeof rawPath !== 'string') {
    return { valid: false, error: 'Le chemin du fichier est obligatoire.' };
  }

  const trimmed = rawPath.trim();
  if (trimmed.length === 0) {
    return { valid: false, error: 'Le chemin du fichier ne peut pas être vide.' };
  }

  if (trimmed.length > 200) {
    return { valid: false, error: 'Le chemin du fichier est trop long (max 200 caractères).' };
  }

  // 1. Détection de Path Traversal
  if (
    trimmed.includes('..') ||
    trimmed.includes('./') ||
    trimmed.includes('.\\') ||
    /^[a-zA-Z]:/.test(trimmed) || // C:\
    trimmed.startsWith('/') ||
    trimmed.startsWith('\\')
  ) {
    return {
      valid: false,
      error: 'Tentative de traversée de dossier (path traversal) interdite.',
    };
  }

  // 2. Caractères interdits dans les noms de fichiers
  if (/[<>:"|?*\x00-\x1F]/.test(trimmed)) {
    return {
      valid: false,
      error: 'Le chemin contient des caractères spéciaux non autorisés.',
    };
  }

  const normalized = normalizeFilePath(trimmed);
  const segments = normalized.split('/');

  // Chaque segment doit être non-vide et valide
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..') {
      return { valid: false, error: 'Segment de chemin invalide.' };
    }
  }

  // 3. Vérification de l'extension
  const dotIndex = normalized.lastIndexOf('.');
  if (dotIndex === -1) {
    return {
      valid: false,
      error: 'Le fichier doit comporter une extension (ex: .html, .css, .js).',
    };
  }

  const ext = normalized.substring(dotIndex).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext as any)) {
    return {
      valid: false,
      error: `Extension "${ext}" non autorisée. Extensions acceptées : ${ALLOWED_EXTENSIONS.join(', ')}.`,
    };
  }

  const language = detectLanguageFromPath(normalized);
  const fileType = detectFileTypeFromPath(normalized);

  return {
    valid: true,
    normalizedPath: normalized,
    language,
    fileType,
  };
}

/**
 * Valide le contenu et la taille d'un fichier
 */
export function validateFileContent(
  content: string,
  maxSizeBytes: number = MAX_FILE_SIZE_BYTES,
): { valid: boolean; error?: string | undefined; sizeBytes: number } {
  if (typeof content !== 'string') {
    return { valid: false, error: 'Le contenu doit être une chaîne de caractères.', sizeBytes: 0 };
  }

  const sizeBytes = Buffer.byteLength(content, 'utf8');
  if (sizeBytes > maxSizeBytes) {
    return {
      valid: false,
      error: `La taille du fichier (${Math.round(sizeBytes / 1024)} Ko) dépasse la limite autorisée de ${Math.round(
        maxSizeBytes / 1024,
      )} Ko.`,
      sizeBytes,
    };
  }

  return { valid: true, sizeBytes };
}

/**
 * Vérifie si un fichier est considéré comme protégé contre la suppression
 */
export function isProtectedProjectFile(filePath: string): boolean {
  const norm = normalizeFilePath(filePath).toLowerCase();
  return norm === 'index.html';
}
