import { PDFParse } from 'pdf-parse';
import type { SourceParser, ParsedDocumentResult } from './types';

export class PdfOcrFallbackParser implements SourceParser {
  async parse(input: {
    buffer?: Buffer | undefined;
    filename?: string | undefined;
  }): Promise<ParsedDocumentResult> {
    const { buffer, filename = 'document.pdf' } = input;
    if (!buffer || buffer.length === 0) {
      throw new Error('Buffer PDF manquant ou vide');
    }

    let rawText = '';
    try {
      const parser = new PDFParse({ data: buffer });
      const textResult = await parser.getText();
      rawText = textResult?.text ?? '';
      await parser.destroy().catch(() => {});
    } catch {
      return {
        text: '',
        title: filename,
        needsReview: true,
        reviewReason: 'Fichier PDF corrompu, protégé par mot de passe ou illisible',
      };
    }

    const cleanedText = rawText
      .replace(/\n+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();

    // Détection de PDF scanné (sans calque de texte exploitable)
    if (cleanedText.length < 30) {
      return {
        text: '',
        title: filename,
        needsReview: true,
        reviewReason: 'PDF scanné détecté sans calque texte (OCR requis)',
      };
    }

    return {
      text: cleanedText,
      title: filename,
      metadata: { format: 'pdf', length: cleanedText.length },
    };
  }
}
