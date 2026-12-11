import { PrismaClient, Prisma } from '@prisma/client';
import { GoogleGenAI } from '@google/genai';
import { prisma as singletonPrisma } from '@/lib/server/prisma';

const defaultPrisma = (singletonPrisma as unknown as PrismaClient) ?? new PrismaClient();

export interface SearchRelevantContextOptions {
  threshold?: number | undefined;
  limit?: number | undefined;
  prismaClient?: PrismaClient | undefined;
  aiClient?: GoogleGenAI | undefined;
  agentId?: string | undefined;
  allowedFolderIds?: string[] | undefined;
  includeLexicalSearch?: boolean | undefined;
}

export interface RelevantChunkResult {
  content: string;
  distance: number;
  lexical_rank?: number | undefined;
}

export class KnowledgeRetrievalService {
  /**
   * Trouve les documents les plus pertinents pour répondre à la question du prospect
   * via la recherche hybride (Similarité cosinus native pgvector <=> + Recherche plein texte PostgreSQL).
   * Isole strictement les données par organisation et par dossier assigné à l'agent.
   */
  static async searchRelevantContext(
    organizationId: string,
    userQuery: string,
    options?: SearchRelevantContextOptions,
  ): Promise<string> {
    if (!userQuery || !userQuery.trim() || !organizationId) {
      return '';
    }

    const db = options?.prismaClient ?? defaultPrisma;
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENAI_API_KEY || '';
    const threshold = options?.threshold ?? 0.3;
    const limit = options?.limit ?? 3;
    const trimmedQuery = userQuery.trim();

    // Résolution des dossiers autorisés pour l'agent
    let targetFolderIds: string[] | undefined = options?.allowedFolderIds;
    if (options?.agentId && targetFolderIds === undefined && db.agentKnowledgeAccess) {
      try {
        const accesses = await db.agentKnowledgeAccess.findMany({
          where: { agentId: options.agentId },
          select: { folderId: true },
        });
        targetFolderIds = accesses.map((a) => a.folderId);
      } catch {
        targetFolderIds = undefined;
      }
    }

    // Calcul de l'embedding ou repli lexical
    const ai =
      options?.aiClient ??
      (apiKey && apiKey !== 'mock_gemini_key' ? new GoogleGenAI({ apiKey }) : null);

    let queryVector: number[] | null = null;
    if (ai) {
      try {
        const response = await ai.models.embedContent({
          model: 'text-embedding-004',
          contents: trimmedQuery,
        });

        queryVector =
          response.embeddings?.[0]?.values ??
          (response as unknown as { embedding?: { values?: number[] } }).embedding?.values ??
          null;
      } catch {
        queryVector = null;
      }
    }

    // Si aucun vecteur n'est généré et que la recherche lexicale pure n'est pas demandée, retour vide
    if (!queryVector || queryVector.length === 0) {
      if (!options?.includeLexicalSearch) {
        return '';
      }
    }

    let similarChunks: RelevantChunkResult[] = [];

    if (queryVector && queryVector.length > 0) {
      const vectorString = `[${queryVector.join(',')}]`;

      if (targetFolderIds !== undefined) {
        if (targetFolderIds.length > 0) {
          similarChunks = await db.$queryRaw<RelevantChunkResult[]>`
            SELECT 
              c.content, 
              (c.embedding <=> ${vectorString}::vector) AS distance,
              ts_rank_cd(to_tsvector('french', c.content), plainto_tsquery('french', ${trimmedQuery})) AS lexical_rank
            FROM "DocumentChunk" c
            INNER JOIN "KnowledgeDocument" d ON c.document_id = d.id
            WHERE d.organization_id = ${organizationId}
              AND (d.folder_id IS NULL OR d.folder_id = ANY(${targetFolderIds}::text[]))
            ORDER BY 
              ((c.embedding <=> ${vectorString}::vector) - (ts_rank_cd(to_tsvector('french', c.content), plainto_tsquery('french', ${trimmedQuery})) * 0.2)) ASC
            LIMIT ${limit}
          `;
        } else {
          // Aucun dossier autorisé : accès uniquement aux documents sans dossier (publics/généraux)
          similarChunks = await db.$queryRaw<RelevantChunkResult[]>`
            SELECT 
              c.content, 
              (c.embedding <=> ${vectorString}::vector) AS distance,
              ts_rank_cd(to_tsvector('french', c.content), plainto_tsquery('french', ${trimmedQuery})) AS lexical_rank
            FROM "DocumentChunk" c
            INNER JOIN "KnowledgeDocument" d ON c.document_id = d.id
            WHERE d.organization_id = ${organizationId}
              AND d.folder_id IS NULL
            ORDER BY 
              ((c.embedding <=> ${vectorString}::vector) - (ts_rank_cd(to_tsvector('french', c.content), plainto_tsquery('french', ${trimmedQuery})) * 0.2)) ASC
            LIMIT ${limit}
          `;
        }
      } else {
        // Pas de restriction d'agent : recherche globale sous-compte
        similarChunks = await db.$queryRaw<RelevantChunkResult[]>`
          SELECT 
            c.content, 
            (c.embedding <=> ${vectorString}::vector) AS distance,
            ts_rank_cd(to_tsvector('french', c.content), plainto_tsquery('french', ${trimmedQuery})) AS lexical_rank
          FROM "DocumentChunk" c
          INNER JOIN "KnowledgeDocument" d ON c.document_id = d.id
          WHERE d.organization_id = ${organizationId}
          ORDER BY 
            ((c.embedding <=> ${vectorString}::vector) - (ts_rank_cd(to_tsvector('french', c.content), plainto_tsquery('french', ${trimmedQuery})) * 0.2)) ASC
          LIMIT ${limit}
        `;
      }
    } else {
      // Repli lexical pur
      if (targetFolderIds !== undefined) {
        if (targetFolderIds.length > 0) {
          similarChunks = await db.$queryRaw<RelevantChunkResult[]>`
            SELECT 
              c.content, 
              0.1 AS distance,
              ts_rank_cd(to_tsvector('french', c.content), plainto_tsquery('french', ${trimmedQuery})) AS lexical_rank
            FROM "DocumentChunk" c
            INNER JOIN "KnowledgeDocument" d ON c.document_id = d.id
            WHERE d.organization_id = ${organizationId}
              AND (d.folder_id IS NULL OR d.folder_id = ANY(${targetFolderIds}::text[]))
            ORDER BY lexical_rank DESC
            LIMIT ${limit}
          `;
        } else {
          similarChunks = await db.$queryRaw<RelevantChunkResult[]>`
            SELECT 
              c.content, 
              0.1 AS distance,
              ts_rank_cd(to_tsvector('french', c.content), plainto_tsquery('french', ${trimmedQuery})) AS lexical_rank
            FROM "DocumentChunk" c
            INNER JOIN "KnowledgeDocument" d ON c.document_id = d.id
            WHERE d.organization_id = ${organizationId}
              AND d.folder_id IS NULL
            ORDER BY lexical_rank DESC
            LIMIT ${limit}
          `;
        }
      } else {
        similarChunks = await db.$queryRaw<RelevantChunkResult[]>`
          SELECT 
            c.content, 
            0.1 AS distance,
            ts_rank_cd(to_tsvector('french', c.content), plainto_tsquery('french', ${trimmedQuery})) AS lexical_rank
          FROM "DocumentChunk" c
          INNER JOIN "KnowledgeDocument" d ON c.document_id = d.id
          WHERE d.organization_id = ${organizationId}
          ORDER BY lexical_rank DESC
          LIMIT ${limit}
        `;
      }
    }

    if (!similarChunks || similarChunks.length === 0) return '';

    return similarChunks
      .filter((chunk) => {
        const dist = Number(chunk.distance);
        return dist < threshold;
      })
      .map((chunk) => chunk.content)
      .join('\n\n---\n\n');
  }
}
