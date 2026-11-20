import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import crypto from 'node:crypto';

const mockRequireUserAndOrg = vi.fn();
const mockCourseFindFirst = vi.fn();
const mockFolderFindFirst = vi.fn();
const mockFolderCreate = vi.fn();
const mockAiAgentFindMany = vi.fn();
const mockAgentKnowledgeAccessUpsert = vi.fn();
const mockKnowledgeDocFindFirst = vi.fn();
const mockKnowledgeDocCreate = vi.fn();
const mockKnowledgeDocUpdate = vi.fn();
const mockOutboxEventCreate = vi.fn();

vi.mock('@/app/api/syncrolum/_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    course: {
      findFirst: (...args: unknown[]) => mockCourseFindFirst(...args),
    },
    knowledgeFolder: {
      findFirst: (...args: unknown[]) => mockFolderFindFirst(...args),
      create: (...args: unknown[]) => mockFolderCreate(...args),
    },
    aiAgent: {
      findMany: (...args: unknown[]) => mockAiAgentFindMany(...args),
    },
    agentKnowledgeAccess: {
      upsert: (...args: unknown[]) => mockAgentKnowledgeAccessUpsert(...args),
    },
    knowledgeDocument: {
      findFirst: (...args: unknown[]) => mockKnowledgeDocFindFirst(...args),
      create: (...args: unknown[]) => mockKnowledgeDocCreate(...args),
      update: (...args: unknown[]) => mockKnowledgeDocUpdate(...args),
    },
    outboxEvent: {
      create: (...args: unknown[]) => mockOutboxEventCreate(...args),
    },
  },
}));

describe('POST /api/syncrolum/memberships/courses/[id]/index-rag', () => {
  beforeEach(() => {
    mockRequireUserAndOrg.mockReset();
    mockCourseFindFirst.mockReset();
    mockFolderFindFirst.mockReset();
    mockFolderCreate.mockReset();
    mockAiAgentFindMany.mockReset();
    mockAgentKnowledgeAccessUpsert.mockReset();
    mockKnowledgeDocFindFirst.mockReset();
    mockKnowledgeDocCreate.mockReset();
    mockKnowledgeDocUpdate.mockReset();
    mockOutboxEventCreate.mockReset();
  });

  const mockCourseData = {
    id: 'crs_100',
    organizationId: 'org_abidjan',
    title: 'Plan de Duplication 48h',
    modules: [
      {
        id: 'mod_1',
        title: 'Jour 1 : Démarrage Rapide',
        lessons: [
          {
            id: 'lsn_1',
            title: 'Vidéo : La Liste des 20 Contacts',
            videoProvider: 'YOUTUBE',
            videoUrl: 'https://youtu.be/dQw4w9WgXcQ',
            contentMd: 'Script WhatsApp : "Salut mon ami, as-tu 5 minutes ?"',
          },
        ],
      },
    ],
  };

  it('links KnowledgeFolder to Coach Duplication (role=TRAINING) and enqueues OutboxEvents for lessons', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'usr_leader',
      organizationId: 'org_abidjan',
    });

    mockCourseFindFirst.mockResolvedValueOnce(mockCourseData);
    mockFolderFindFirst.mockResolvedValueOnce(null);
    mockFolderCreate.mockResolvedValueOnce({
      id: 'fld_new_1',
      name: 'Formation : Plan de Duplication 48h',
    });

    // Coach Duplication trouvé
    mockAiAgentFindMany.mockResolvedValueOnce([
      { id: 'agt_coach_1', name: 'Coach Duplication (48h)' },
    ]);

    // Première ingestion : aucun document existant
    mockKnowledgeDocFindFirst.mockResolvedValue(null);
    mockKnowledgeDocCreate.mockResolvedValue({ id: 'doc_created_1' });

    const { POST } = await import('./courses/[id]/index-rag/route');
    const req = new NextRequest(
      'http://localhost/api/syncrolum/memberships/courses/crs_100/index-rag',
      {
        method: 'POST',
      },
    );

    const res = await POST(req, { params: Promise.resolve({ id: 'crs_100' }) });
    expect(res.status).toBe(202);

    const data = await res.json();
    expect(data.folderId).toBe('fld_new_1');
    expect(data.linkedAgentsCount).toBe(1);
    expect(data.queuedDocumentsCount).toBe(2); // 1 pour la vidéo YouTube + 1 pour le script TXT

    // Vérification de la liaison AgentKnowledgeAccess
    expect(mockAgentKnowledgeAccessUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          agentId_folderId: {
            agentId: 'agt_coach_1',
            folderId: 'fld_new_1',
          },
        },
      }),
    );

    // Vérification que les événements OutboxEvent ont été poussés
    expect(mockOutboxEventCreate).toHaveBeenCalledTimes(2);
    expect(mockOutboxEventCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          kind: 'KNOWLEDGE_INGESTION_REQUESTED',
          status: 'PENDING',
        }),
      }),
    );
  });

  it('idempotence: skips enqueuing OutboxEvents if contentHash has not changed', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'usr_leader',
      organizationId: 'org_abidjan',
    });

    mockCourseFindFirst.mockResolvedValueOnce(mockCourseData);
    mockFolderFindFirst.mockResolvedValueOnce({ id: 'fld_existing_1' });
    mockAiAgentFindMany.mockResolvedValueOnce([]);

    const expectedYtHash = crypto
      .createHash('sha256')
      .update('YOUTUBE:https://youtu.be/dQw4w9WgXcQ')
      .digest('hex');
    const expectedTxtHash = crypto
      .createHash('sha256')
      .update('TXT:Script WhatsApp : "Salut mon ami, as-tu 5 minutes ?"')
      .digest('hex');

    // Les documents existent déjà avec le même hash exact !
    mockKnowledgeDocFindFirst.mockImplementation(
      ({ where }: { where: { sourceUrl?: string; sourceType?: string } }) => {
        if (where.sourceUrl) {
          return Promise.resolve({
            id: 'doc_yt',
            contentHash: expectedYtHash,
          });
        }
        return Promise.resolve({
          id: 'doc_txt',
          contentHash: expectedTxtHash,
        });
      },
    );

    const { POST } = await import('./courses/[id]/index-rag/route');
    const req = new NextRequest(
      'http://localhost/api/syncrolum/memberships/courses/crs_100/index-rag',
      {
        method: 'POST',
      },
    );

    const res = await POST(req, { params: Promise.resolve({ id: 'crs_100' }) });
    expect(res.status).toBe(202);

    const data = await res.json();
    // Idempotence : 0 document enfilé car contenu inchangé
    expect(data.queuedDocumentsCount).toBe(0);
    expect(mockOutboxEventCreate).not.toHaveBeenCalled();
  });
});
