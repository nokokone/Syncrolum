import { describe, it, expect, beforeEach, vi } from 'vitest';
import { uploadAndIngestPDF, addManualQA } from './knowledge';
import { requireActionOrg } from '@/lib/server/tenant/action-org';
import { KnowledgeIngestionService } from '@/lib/syncrolum/ai/rag-ingestion';
import { revalidatePath } from 'next/cache';
import { PDFParse } from 'pdf-parse';

// Isolation multi-tenant : l'action authentifie l'appelant et vérifie son accès
// à l'organisation. Ici on simule un membre autorisé de l'organisation demandée.
vi.mock('@/lib/server/tenant/action-org', () => ({
  requireActionOrg: vi.fn(async (orgId?: string | null) => ({
    userId: 'user_test',
    organizationId: orgId || 'org_resolved',
  })),
}));

// Mock de next/cache
vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

// Mock de KnowledgeIngestionService
vi.mock('@/lib/syncrolum/ai/rag-ingestion', () => ({
  KnowledgeIngestionService: {
    ingestDocument: vi.fn(),
  },
}));

// Mock de pdf-parse
const mockGetText = vi.fn();
const mockDestroy = vi.fn();

vi.mock('pdf-parse', () => {
  return {
    PDFParse: vi.fn().mockImplementation(() => ({
      getText: mockGetText,
      destroy: mockDestroy,
    })),
  };
});

describe('Server Actions: Knowledge Base Ingestion', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDestroy.mockResolvedValue(undefined);
  });

  describe('uploadAndIngestPDF', () => {
    it('returns error when file is missing from formData', async () => {
      const formData = new FormData();
      formData.append('organizationId', 'org_test');

      const res = await uploadAndIngestPDF(formData);

      expect(res.success).toBe(false);
      expect(res.error).toBe("Fichier ou identifiant de l'organisation manquant.");
      expect(KnowledgeIngestionService.ingestDocument).not.toHaveBeenCalled();
    });

    it('returns error when organizationId is missing and the session has no organization', async () => {
      // Sans identifiant, l'organisation est résolue depuis la session ;
      // ici la session n'en a aucune.
      vi.mocked(requireActionOrg).mockRejectedValueOnce(
        new Error('Aucune organisation associée à ce compte.'),
      );
      const file = new File(['dummy content'], 'document.pdf', { type: 'application/pdf' });
      const formData = new FormData();
      formData.append('file', file);

      const res = await uploadAndIngestPDF(formData);

      expect(res.success).toBe(false);
      expect(res.error).toBe('Aucune organisation associée à ce compte.');
      expect(KnowledgeIngestionService.ingestDocument).not.toHaveBeenCalled();
    });

    it('rejects files larger than MAX_FILE_SIZE (10 MB)', async () => {
      const largeFile = new File(['a'], 'huge.pdf', { type: 'application/pdf' });
      Object.defineProperty(largeFile, 'size', { value: 11 * 1024 * 1024 });

      const formData = new FormData();
      formData.append('file', largeFile);
      formData.append('organizationId', 'org_test');

      const res = await uploadAndIngestPDF(formData);

      expect(res.success).toBe(false);
      expect(res.error).toContain('trop volumineux');
      expect(KnowledgeIngestionService.ingestDocument).not.toHaveBeenCalled();
    });

    it('rejects files that are not PDF', async () => {
      const txtFile = new File(['sample text'], 'notes.txt', { type: 'text/plain' });
      const formData = new FormData();
      formData.append('file', txtFile);
      formData.append('organizationId', 'org_test');

      const res = await uploadAndIngestPDF(formData);

      expect(res.success).toBe(false);
      expect(res.error).toBe('Seul le format PDF est autorisé.');
      expect(KnowledgeIngestionService.ingestDocument).not.toHaveBeenCalled();
    });

    it('handles corrupted or unparseable PDFs gracefully', async () => {
      mockGetText.mockRejectedValueOnce(new Error('Invalid PDF header'));

      const corruptedFile = new File(['not a real pdf'], 'bad.pdf', { type: 'application/pdf' });
      const formData = new FormData();
      formData.append('file', corruptedFile);
      formData.append('organizationId', 'org_test');

      const res = await uploadAndIngestPDF(formData);

      expect(res.success).toBe(false);
      expect(res.error).toContain('Impossible de lire ce PDF');
      expect(KnowledgeIngestionService.ingestDocument).not.toHaveBeenCalled();
    });

    it('rejects PDFs with empty extracted text (e.g., scanned images without OCR)', async () => {
      mockGetText.mockResolvedValueOnce({ text: '    \n\n  ' });

      const emptyPdf = new File(['binary content'], 'empty.pdf', { type: 'application/pdf' });
      const formData = new FormData();
      formData.append('file', emptyPdf);
      formData.append('organizationId', 'org_test');

      const res = await uploadAndIngestPDF(formData);

      expect(res.success).toBe(false);
      expect(res.error).toContain("semble vide ou est composé uniquement d'images");
      expect(KnowledgeIngestionService.ingestDocument).not.toHaveBeenCalled();
    });

    it('successfully extracts, cleans text and calls KnowledgeIngestionService with revalidation', async () => {
      const rawPdfText =
        'Bienvenue chez Syncrolum.\n\nCe document détaille\nles commissions du pack Leader.\n   Rémunération : 20%.';
      mockGetText.mockResolvedValueOnce({ text: rawPdfText });
      vi.mocked(KnowledgeIngestionService.ingestDocument).mockResolvedValueOnce('doc_ingested_999');

      const validPdf = new File(['valid pdf content'], 'Grille_Tarifaire_2026.pdf', {
        type: 'application/pdf',
      });
      const formData = new FormData();
      formData.append('file', validPdf);
      formData.append('organizationId', 'org_123');

      const res = await uploadAndIngestPDF(formData);

      expect(res.success).toBe(true);
      expect(res.documentId).toBe('doc_ingested_999');
      expect(res.message).toContain('PDF lu, vectorisé et mémorisé avec succès');

      // Vérification du nettoyage sémantique :
      const expectedCleanedText =
        'Bienvenue chez Syncrolum. Ce document détaille les commissions du pack Leader. Rémunération : 20%.';
      expect(KnowledgeIngestionService.ingestDocument).toHaveBeenCalledWith(
        'org_123',
        'Grille_Tarifaire_2026.pdf',
        expectedCleanedText,
        { type: 'PDF' },
      );

      // Vérification des invalidations de cache Next.js
      expect(revalidatePath).toHaveBeenCalledWith('/app/settings/knowledge');
      expect(revalidatePath).toHaveBeenCalledWith('/app/ai-agents');
    });
  });

  describe('addManualQA', () => {
    it('returns error when organizationId is missing and the session has no organization', async () => {
      vi.mocked(requireActionOrg).mockRejectedValueOnce(
        new Error('Aucune organisation associée à ce compte.'),
      );
      const res = await addManualQA('', 'Comment rejoindre ?', 'En achetant le pack de démarrage.');

      expect(res.success).toBe(false);
      expect(res.error).toBe('Aucune organisation associée à ce compte.');
      expect(KnowledgeIngestionService.ingestDocument).not.toHaveBeenCalled();
    });

    it('returns error when question or answer is empty', async () => {
      const res1 = await addManualQA('org_123', '   ', 'Une réponse valide.');
      expect(res1.success).toBe(false);
      expect(res1.error).toBe('La question et la réponse sont requises.');

      const res2 = await addManualQA('org_123', 'Une question valide ?', '   ');
      expect(res2.success).toBe(false);
      expect(res2.error).toBe('La question et la réponse sont requises.');

      expect(KnowledgeIngestionService.ingestDocument).not.toHaveBeenCalled();
    });

    it('formats QA text and truncates long titles appropriately', async () => {
      vi.mocked(KnowledgeIngestionService.ingestDocument).mockResolvedValueOnce('doc_qa_777');

      const longQuestion =
        'Quelle est la procédure exacte et les étapes détaillées pour demander un retrait vers Orange Money ?';
      const answer =
        "Il faut aller dans l'onglet Portefeuille, cliquer sur Retirer, choisir Orange Money et valider avec le code OTP.";

      const res = await addManualQA('org_123', longQuestion, answer);

      expect(res.success).toBe(true);
      expect(res.documentId).toBe('doc_qa_777');

      const expectedTitle = `${longQuestion.substring(0, 50)}...`;
      const expectedCombined = `Question: ${longQuestion}\nRéponse: ${answer}`;

      expect(KnowledgeIngestionService.ingestDocument).toHaveBeenCalledWith(
        'org_123',
        expectedTitle,
        expectedCombined,
        { type: 'FAQ_MANUELLE' },
      );

      expect(revalidatePath).toHaveBeenCalledWith('/app/settings/knowledge');
      expect(revalidatePath).toHaveBeenCalledWith('/app/ai-agents');
    });

    it('handles ingestion service rejection gracefully', async () => {
      vi.mocked(KnowledgeIngestionService.ingestDocument).mockRejectedValueOnce(
        new Error('Embedding quota exceeded'),
      );

      const res = await addManualQA('org_123', 'Question ?', 'Réponse.');

      expect(res.success).toBe(false);
      expect(res.error).toBe('Embedding quota exceeded');
    });
  });

  describe('isolation multi-tenant', () => {
    it("refuse d'écrire dans la base de connaissances d'une organisation non autorisée", async () => {
      vi.mocked(requireActionOrg).mockRejectedValueOnce(
        new Error('Accès refusé à cette organisation.'),
      );
      const res = await addManualQA('org_victime', 'Question piégée ?', 'Réponse injectée.');

      expect(res.success).toBe(false);
      expect(res.error).toBe('Accès refusé à cette organisation.');
      expect(requireActionOrg).toHaveBeenCalledWith('org_victime');
      expect(KnowledgeIngestionService.ingestDocument).not.toHaveBeenCalled();
    });
  });
});
