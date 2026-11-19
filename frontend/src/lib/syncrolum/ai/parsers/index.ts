export * from './types';
export * from './office-parser';
export * from './pdf-ocr-fallback';
export * from './web-parser';
export * from './youtube-parser';

import { OfficeParser } from './office-parser';
import { PdfOcrFallbackParser } from './pdf-ocr-fallback';
import { WebParser } from './web-parser';
import { YoutubeParser } from './youtube-parser';
import type { ParsedDocumentResult } from './types';

/**
 * Routeur universel de parsing selon le sourceType ou l'extension du fichier
 */
export async function parseKnowledgeSource(params: {
  sourceType: string;
  buffer?: Buffer | undefined;
  url?: string | undefined;
  filename?: string | undefined;
}): Promise<ParsedDocumentResult> {
  const { sourceType, buffer, url, filename = '' } = params;
  const upperType = sourceType.toUpperCase();

  if (upperType === 'WEB' || upperType === 'URL') {
    const parser = new WebParser();
    return parser.parse({ url });
  }

  if (upperType === 'YOUTUBE' || upperType === 'VIDEO') {
    const parser = new YoutubeParser();
    return parser.parse({ url });
  }

  const lowerName = filename.toLowerCase();

  if (upperType === 'PDF' || lowerName.endsWith('.pdf')) {
    const parser = new PdfOcrFallbackParser();
    return parser.parse({ buffer, filename });
  }

  if (
    upperType === 'DOCX' ||
    upperType === 'XLSX' ||
    upperType === 'CSV' ||
    upperType === 'TXT' ||
    lowerName.endsWith('.docx') ||
    lowerName.endsWith('.xlsx') ||
    lowerName.endsWith('.xls') ||
    lowerName.endsWith('.csv') ||
    lowerName.endsWith('.txt') ||
    lowerName.endsWith('.md')
  ) {
    const parser = new OfficeParser();
    return parser.parse({ buffer, filename });
  }

  // Repli texte brut
  if (buffer) {
    return {
      text: buffer.toString('utf-8'),
      title: filename,
    };
  }

  return {
    text: '',
    title: filename,
    needsReview: true,
    reviewReason: `Format non supporté : ${sourceType}`,
  };
}
