import * as mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import type { SourceParser, ParsedDocumentResult } from './types';

export class OfficeParser implements SourceParser {
  async parse(input: {
    buffer?: Buffer | undefined;
    filename?: string | undefined;
  }): Promise<ParsedDocumentResult> {
    const { buffer, filename = '' } = input;
    if (!buffer || buffer.length === 0) {
      throw new Error('Buffer vide ou inexistant pour le document Office');
    }

    const lowerName = filename.toLowerCase();

    // 1. Documents Word (.docx)
    if (lowerName.endsWith('.docx')) {
      const result = await mammoth.extractRawText({ buffer });
      const cleaned = result.value
        .replace(/\n{3,}/g, '\n\n')
        .trim();

      if (!cleaned || cleaned.length < 10) {
        return {
          text: '',
          title: filename,
          needsReview: true,
          reviewReason: 'Fichier DOCX vide ou sans texte lisible',
        };
      }

      return {
        text: cleaned,
        title: filename,
        metadata: { format: 'docx' },
      };
    }

    // 2. Tableurs Excel (.xlsx, .xls) ou CSV (.csv)
    if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls') || lowerName.endsWith('.csv')) {
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheetTexts: string[] = [];

      for (const sheetName of workbook.SheetNames) {
        const sheet = workbook.Sheets[sheetName];
        if (!sheet) continue;
        const csv = XLSX.utils.sheet_to_csv(sheet);
        if (csv.trim()) {
          sheetTexts.push(`--- Feuille: ${sheetName} ---\n${csv.trim()}`);
        }
      }

      const fullText = sheetTexts.join('\n\n');
      if (!fullText || fullText.length < 10) {
        return {
          text: '',
          title: filename,
          needsReview: true,
          reviewReason: 'Tableur Excel/CSV vide',
        };
      }

      return {
        text: fullText,
        title: filename,
        metadata: { format: 'xlsx', sheetCount: workbook.SheetNames.length },
      };
    }

    // 3. Fichiers texte brut (.txt, .md, etc.)
    const text = buffer.toString('utf-8').trim();
    return {
      text,
      title: filename,
      metadata: { format: 'text' },
    };
  }
}
