import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';
import { KnowledgeIngestionService } from '@/lib/syncrolum/ai/rag-ingestion';

const mockRequireUserAndOrg = vi.fn();
const mockDocFindMany = vi.fn();
const mockDocFindFirst = vi.fn();
const mockDocDelete = vi.fn();

vi.mock('../../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) =>
    NextResponse.json({ error: code, message: message ?? code }, { status }),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    knowledgeDocument: {
      findMany: (...args: unknown[]) => mockDocFindMany(...args),
      findFirst: (...args: unknown[]) => mockDocFindFirst(...args),
      delete: (...args: unknown[]) => mockDocDelete(...args),
    },
  },
}));

vi.mock('@/lib/syncrolum/ai/rag-ingestion', () => ({
  KnowledgeIngestionService: {
    ingestDocument: vi.fn(),
  },
}));

describe('/api/syncrolum/ai/knowledge route', () => {
  beforeEach(() => {
    mockRequireUserAndOrg.mockReset();
    mockDocFindMany.mockReset();
    mockDocFindFirst.mockReset();
    mockDocDelete.mockReset();
    vi.mocked(KnowledgeIngestionService.ingestDocument).mockReset();

    mockRequireUserAndOrg.mockResolvedValue({
      userId: 'user_1',
      organizationId: 'org_test_1',
    });
  });

  describe('GET /api/syncrolum/ai/knowledge', () => {
    it('returns list of documents and total memory chunks for organization', async () => {
      mockDocFindMany.mockResolvedValueOnce([
        {
          id: 'doc_1',
          title: 'Grille_Tarifaire.pdf',
          type: 'PDF',
          created_at: new Date('2026-11-17T09:00:00Z'),
          _count: { chunks: 12 },
        },
        {
          id: 'doc_2',
          title: 'Objection Pyramide',
          type: 'FAQ_MANUELLE',
          created_at: new Date('2026-11-16T15:00:00Z'),
          _count: { chunks: 2 },
        },
      ]);

      const { GET } = await import('./route');
      const req = new NextRequest('http://localhost/api/syncrolum/ai/knowledge');
      const res = await GET(req);

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.ok).toBe(true);
      expect(data.totalChunks).toBe(14);
      expect(data.documents).toHaveLength(2);
      expect(data.documents[0].status).toBe('VECTORIZED');
      expect(data.documents[0].chunks).toBe(12);
    });
  });

  describe('POST /api/syncrolum/ai/knowledge', () => {
    it('ingests a manual Q&A document via KnowledgeIngestionService', async () => {
      vi.mocked(KnowledgeIngestionService.ingestDocument).mockResolvedValueOnce('doc_qa_123');

      const { POST } = await import('./route');
      const req = new NextRequest('http://localhost/api/syncrolum/ai/knowledge', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          type: 'FAQ_MANUELLE',
          question: 'Quel est le coût du Pack Pro ?',
          answer: 'Le Pack Pro coûte 50 000 FCFA avec 3 boîtes incluses.',
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.ok).toBe(true);
      expect(data.documentId).toBe('doc_qa_123');

      expect(KnowledgeIngestionService.ingestDocument).toHaveBeenCalledWith(
        'org_test_1',
        'Quel est le coût du Pack Pro ?',
        'Question: Quel est le coût du Pack Pro ?\nRéponse: Le Pack Pro coûte 50 000 FCFA avec 3 boîtes incluses.',
        { type: 'FAQ_MANUELLE' },
      );
    });

    it('ingests a raw PDF text document', async () => {
      vi.mocked(KnowledgeIngestionService.ingestDocument).mockResolvedValueOnce('doc_pdf_456');

      const { POST } = await import('./route');
      const req = new NextRequest('http://localhost/api/syncrolum/ai/knowledge', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          type: 'PDF',
          title: 'Plan_Remuneration_2026.pdf',
          text: 'Voici le plan de rémunération binaire complet du réseau...',
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.ok).toBe(true);
      expect(data.documentId).toBe('doc_pdf_456');

      expect(KnowledgeIngestionService.ingestDocument).toHaveBeenCalledWith(
        'org_test_1',
        'Plan_Remuneration_2026.pdf',
        'Voici le plan de rémunération binaire complet du réseau...',
        { type: 'PDF' },
      );
    });

    it('returns 400 when body fails schema validation', async () => {
      const { POST } = await import('./route');
      const req = new NextRequest('http://localhost/api/syncrolum/ai/knowledge', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          type: 'INVALID_TYPE',
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBe('VALIDATION_FAILED');
    });
  });

  describe('DELETE /api/syncrolum/ai/knowledge', () => {
    it('deletes document when user owns it', async () => {
      mockDocFindFirst.mockResolvedValueOnce({ id: 'doc_1' });
      mockDocDelete.mockResolvedValueOnce({ id: 'doc_1' });

      const { DELETE } = await import('./route');
      const req = new NextRequest('http://localhost/api/syncrolum/ai/knowledge?id=doc_1', {
        method: 'DELETE',
      });

      const res = await DELETE(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.ok).toBe(true);
      expect(mockDocDelete).toHaveBeenCalledWith({ where: { id: 'doc_1' } });
    });

    it('returns 404 when document not found in organization', async () => {
      mockDocFindFirst.mockResolvedValueOnce(null);

      const { DELETE } = await import('./route');
      const req = new NextRequest('http://localhost/api/syncrolum/ai/knowledge?id=unknown_doc', {
        method: 'DELETE',
      });

      const res = await DELETE(req);
      expect(res.status).toBe(404);
      expect(mockDocDelete).not.toHaveBeenCalled();
    });
  });
});
