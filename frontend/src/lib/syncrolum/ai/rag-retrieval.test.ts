import { describe, it, expect, vi, beforeEach } from 'vitest';
import { KnowledgeRetrievalService } from './rag-retrieval';
import type { PrismaClient } from '@prisma/client';
import type { GoogleGenAI } from '@google/genai';

describe('KnowledgeRetrievalService (Moteur de Recherche Sémantique RAG)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns empty string if userQuery or organizationId is empty or whitespace', async () => {
    const res1 = await KnowledgeRetrievalService.searchRelevantContext('org_1', '');
    const res2 = await KnowledgeRetrievalService.searchRelevantContext('org_1', '   ');
    const res3 = await KnowledgeRetrievalService.searchRelevantContext('', 'Quel est le prix ?');

    expect(res1).toBe('');
    expect(res2).toBe('');
    expect(res3).toBe('');
  });

  it('returns empty string if embedding model returns no values', async () => {
    const mockAi = {
      models: {
        embedContent: vi.fn().mockResolvedValue({ embeddings: [] }),
      },
    } as unknown as GoogleGenAI;

    const mockPrisma = {
      $queryRaw: vi.fn(),
    } as unknown as PrismaClient;

    const res = await KnowledgeRetrievalService.searchRelevantContext(
      'org_1',
      'Quel est le prix du pack leader ?',
      {
        prismaClient: mockPrisma,
        aiClient: mockAi,
      },
    );

    expect(res).toBe('');
    expect(mockPrisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('retrieves relevant chunks under the distance threshold and formats them with separators', async () => {
    const mockQueryVector = Array(768).fill(0.05);

    const mockAi = {
      models: {
        embedContent: vi.fn().mockResolvedValue({
          embeddings: [{ values: mockQueryVector }],
        }),
      },
    } as unknown as GoogleGenAI;

    const mockChunks = [
      {
        content: 'Pack Leader : 500 000 XOF comprenant 10 kits et formation certifiante.',
        distance: 0.12, // Très pertinent (< 0.3)
      },
      {
        content: 'Pack Standard : 150 000 XOF comprenant 3 kits.',
        distance: 0.28, // Pertinent (< 0.3)
      },
      {
        content: 'Conditions générales de retour sous 14 jours.',
        distance: 0.65, // Hors-sujet (> 0.3, rejeté)
      },
    ];

    const mockQueryRaw = vi.fn().mockResolvedValue(mockChunks);

    const mockPrisma = {
      $queryRaw: mockQueryRaw,
    } as unknown as PrismaClient;

    const context = await KnowledgeRetrievalService.searchRelevantContext(
      'org_leaders_1',
      'Quel est le prix du Pack Leader ?',
      {
        prismaClient: mockPrisma,
        aiClient: mockAi,
      },
    );

    // 1. Vérifie l'appel au modèle d'embedding Google
    expect(mockAi.models.embedContent).toHaveBeenCalledWith({
      model: 'text-embedding-004',
      contents: 'Quel est le prix du Pack Leader ?',
    });

    // 2. Vérifie l'appel de requête SQL pgvector
    expect(mockQueryRaw).toHaveBeenCalledTimes(1);

    // 3. Vérifie le filtrage selon le seuil 0.3
    expect(context).toContain('Pack Leader : 500 000 XOF');
    expect(context).toContain('Pack Standard : 150 000 XOF');
    expect(context).not.toContain('Conditions générales de retour');

    // 4. Vérifie le séparateur formaté
    expect(context).toContain('\n\n---\n\n');
  });

  it('returns empty string if all chunks exceed the distance threshold', async () => {
    const mockAi = {
      models: {
        embedContent: vi.fn().mockResolvedValue({
          embeddings: [{ values: [0.1, 0.2, 0.3] }],
        }),
      },
    } as unknown as GoogleGenAI;

    const mockChunks = [
      { content: 'Texte hors-sujet 1', distance: 0.55 },
      { content: 'Texte hors-sujet 2', distance: 0.82 },
    ];

    const mockPrisma = {
      $queryRaw: vi.fn().mockResolvedValue(mockChunks),
    } as unknown as PrismaClient;

    const context = await KnowledgeRetrievalService.searchRelevantContext(
      'org_1',
      'Comment fonctionne le bonus de recommandation ?',
      {
        prismaClient: mockPrisma,
        aiClient: mockAi,
      },
    );

    expect(context).toBe('');
  });

  it('respects custom threshold and limit options', async () => {
    const mockAi = {
      models: {
        embedContent: vi.fn().mockResolvedValue({
          embeddings: [{ values: [0.1, 0.2, 0.3] }],
        }),
      },
    } as unknown as GoogleGenAI;

    const mockChunks = [
      { content: 'Chunk modérément proche', distance: 0.35 },
    ];

    const mockPrisma = {
      $queryRaw: vi.fn().mockResolvedValue(mockChunks),
    } as unknown as PrismaClient;

    const context = await KnowledgeRetrievalService.searchRelevantContext(
      'org_1',
      'Question',
      {
        threshold: 0.4, // Seuil élargi
        limit: 5,
        prismaClient: mockPrisma,
        aiClient: mockAi,
      },
    );

    expect(context).toBe('Chunk modérément proche');
  });
});
