import { describe, it, expect, vi, beforeEach } from 'vitest';
import { KnowledgeIngestionService } from './rag-ingestion';
import type { PrismaClient } from '@prisma/client';
import type { GoogleGenAI } from '@google/genai';

describe('KnowledgeIngestionService (Pipeline RAG Vectoriel)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('chunkText', () => {
    it('returns empty array for empty or whitespace text', () => {
      expect(KnowledgeIngestionService.chunkText('', 1000)).toEqual([]);
      expect(KnowledgeIngestionService.chunkText('   ', 1000)).toEqual([]);
    });

    it('splits text into chunks adhering to maxLength at word boundaries', () => {
      const text =
        'Paragraphe un avec plusieurs mots pour tester le découpage sémantique du texte. ' +
        'Deuxième paragraphe avec des informations importantes sur les produits MLM. ' +
        'Troisième paragraphe avec les conditions générales et la grille tarifaire 2026.';

      const chunks = KnowledgeIngestionService.chunkText(text, 80);
      expect(chunks.length).toBeGreaterThan(1);
      for (const chunk of chunks) {
        expect(chunk.length).toBeLessThanOrEqual(80);
      }
    });

    it('falls back to hard slicing if text has no whitespace', () => {
      const longWord = 'a'.repeat(250);
      const chunks = KnowledgeIngestionService.chunkText(longWord, 100);
      expect(chunks.length).toBe(3);
      expect(chunks[0]).toBe('a'.repeat(100));
      expect(chunks[1]).toBe('a'.repeat(100));
      expect(chunks[2]).toBe('a'.repeat(50));
    });
  });

  describe('ingestDocument', () => {
    it('creates document, generates embeddings via text-embedding-004, and inserts raw pgvector chunks', async () => {
      const mockCreate = vi.fn().mockResolvedValue({
        id: 'doc_123',
        organization_id: 'org_test_1',
        title: 'Grille_Tarifaire_2026.pdf',
        type: 'PDF',
      });

      const mockExecuteRaw = vi.fn().mockResolvedValue(1);

      const mockPrisma = {
        knowledgeDocument: {
          create: mockCreate,
        },
        $executeRaw: mockExecuteRaw,
      } as unknown as PrismaClient;

      const mockEmbedContent = vi.fn().mockResolvedValue({
        embeddings: [
          {
            values: Array(768).fill(0.025),
          },
        ],
      });

      const mockAi = {
        models: {
          embedContent: mockEmbedContent,
        },
      } as unknown as GoogleGenAI;

      const docId = await KnowledgeIngestionService.ingestDocument(
        'org_test_1',
        'Grille_Tarifaire_2026.pdf',
        'Pack Bronze: 50 000 XOF. Pack Argent: 150 000 XOF. Pack Or: 300 000 XOF.',
        {
          type: 'PDF',
          chunkSize: 1000,
          prismaClient: mockPrisma,
          aiClient: mockAi,
        },
      );

      expect(docId).toBe('doc_123');

      // 1. Verifie la creation du document racine
      expect(mockCreate).toHaveBeenCalledWith({
        data: {
          organization_id: 'org_test_1',
          title: 'Grille_Tarifaire_2026.pdf',
          type: 'PDF',
        },
      });

      // 2. Verifie l'appel au modele Google text-embedding-004
      expect(mockEmbedContent).toHaveBeenCalledWith({
        model: 'text-embedding-004',
        contents: expect.stringContaining('Pack Bronze'),
      });

      // 3. Verifie l'insertion SQL brute pgvector
      expect(mockExecuteRaw).toHaveBeenCalledTimes(1);
    });

    it('handles multiple chunks sequentially with embeddings', async () => {
      const mockCreate = vi.fn().mockResolvedValue({
        id: 'doc_456',
        organization_id: 'org_test_2',
        title: 'FAQ_Produits.txt',
        type: 'TXT',
      });

      const mockExecuteRaw = vi.fn().mockResolvedValue(1);

      const mockPrisma = {
        knowledgeDocument: {
          create: mockCreate,
        },
        $executeRaw: mockExecuteRaw,
      } as unknown as PrismaClient;

      const mockEmbedContent = vi
        .fn()
        .mockResolvedValueOnce({
          embeddings: [{ values: [0.1, 0.2, 0.3] }],
        })
        .mockResolvedValueOnce({
          embeddings: [{ values: [0.4, 0.5, 0.6] }],
        });

      const mockAi = {
        models: {
          embedContent: mockEmbedContent,
        },
      } as unknown as GoogleGenAI;

      const text =
        'Premier bloc de contenu sur les complements alimentaires et vitamines. ' +
        'Deuxieme bloc de contenu sur le plan de remuneration binaire et les bonus.';

      const docId = await KnowledgeIngestionService.ingestDocument(
        'org_test_2',
        'FAQ_Produits.txt',
        text,
        {
          chunkSize: 75,
          prismaClient: mockPrisma,
          aiClient: mockAi,
        },
      );

      expect(docId).toBe('doc_456');
      expect(mockEmbedContent).toHaveBeenCalledTimes(2);
      expect(mockExecuteRaw).toHaveBeenCalledTimes(2);
    });
  });
});
