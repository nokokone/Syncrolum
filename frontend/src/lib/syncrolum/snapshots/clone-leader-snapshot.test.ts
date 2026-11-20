import { describe, it, expect, beforeEach, vi } from 'vitest';
import { cloneLeaderSnapshot, LeaderSnapshotError } from './clone-leader-snapshot';

const mockLeaderSnapshotFindUnique = vi.fn();
const mockLeaderSnapshotUpdate = vi.fn();
const mockFunnelFindMany = vi.fn();
const mockFunnelFindFirst = vi.fn();
const mockFunnelCreate = vi.fn();
const mockFunnelStepCreate = vi.fn();
const mockFunnelStepUpdate = vi.fn();
const mockFunnelOfferCreate = vi.fn();
const mockCourseFindMany = vi.fn();
const mockCourseFindUnique = vi.fn();
const mockCourseCreate = vi.fn();
const mockCourseModuleCreate = vi.fn();
const mockLessonCreate = vi.fn();
const mockKnowledgeFolderFindMany = vi.fn();
const mockKnowledgeFolderCreate = vi.fn();
const mockKnowledgeDocumentCreate = vi.fn();
const mockAiAgentFindMany = vi.fn();
const mockAiAgentCreate = vi.fn();
const mockAgentKnowledgeAccessCreate = vi.fn();
const mockExecuteRawUnsafe = vi.fn();
const mockContactCreate = vi.fn();
const mockOrderCreate = vi.fn();
const mockWalletCreate = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    leaderSnapshot: {
      findUnique: (...args: unknown[]) => mockLeaderSnapshotFindUnique(...args),
      update: (...args: unknown[]) => mockLeaderSnapshotUpdate(...args),
    },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => {
      const txMock = {
        funnel: {
          findMany: (...args: unknown[]) => mockFunnelFindMany(...args),
          findFirst: (...args: unknown[]) => mockFunnelFindFirst(...args),
          create: (...args: unknown[]) => mockFunnelCreate(...args),
        },
        funnelStep: {
          create: (...args: unknown[]) => mockFunnelStepCreate(...args),
          update: (...args: unknown[]) => mockFunnelStepUpdate(...args),
        },
        funnelOffer: {
          create: (...args: unknown[]) => mockFunnelOfferCreate(...args),
        },
        course: {
          findMany: (...args: unknown[]) => mockCourseFindMany(...args),
          findUnique: (...args: unknown[]) => mockCourseFindUnique(...args),
          create: (...args: unknown[]) => mockCourseCreate(...args),
        },
        courseModule: {
          create: (...args: unknown[]) => mockCourseModuleCreate(...args),
        },
        lesson: {
          create: (...args: unknown[]) => mockLessonCreate(...args),
        },
        knowledgeFolder: {
          findMany: (...args: unknown[]) => mockKnowledgeFolderFindMany(...args),
          create: (...args: unknown[]) => mockKnowledgeFolderCreate(...args),
        },
        knowledgeDocument: {
          create: (...args: unknown[]) => mockKnowledgeDocumentCreate(...args),
        },
        aiAgent: {
          findMany: (...args: unknown[]) => mockAiAgentFindMany(...args),
          create: (...args: unknown[]) => mockAiAgentCreate(...args),
        },
        agentKnowledgeAccess: {
          create: (...args: unknown[]) => mockAgentKnowledgeAccessCreate(...args),
        },
        leaderSnapshot: {
          update: (...args: unknown[]) => mockLeaderSnapshotUpdate(...args),
        },
        contact: {
          create: (...args: unknown[]) => mockContactCreate(...args),
        },
        order: {
          create: (...args: unknown[]) => mockOrderCreate(...args),
        },
        wallet: {
          create: (...args: unknown[]) => mockWalletCreate(...args),
        },
        $executeRawUnsafe: (...args: unknown[]) => mockExecuteRawUnsafe(...args),
      };
      return fn(txMock);
    },
  },
}));

describe('Leader Snapshot 1-Click Duplication Engine', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects unknown or inactive shareCode with SNAPSHOT_NOT_FOUND 404', async () => {
    mockLeaderSnapshotFindUnique.mockResolvedValueOnce(null);

    await expect(
      cloneLeaderSnapshot({
        shareCode: 'UNKNOWN-CODE',
        targetOrganizationId: 'org_target',
      }),
    ).rejects.toThrowError(LeaderSnapshotError);
  });

  it('rejects cloning own organization with CANNOT_CLONE_OWN_ORG 422', async () => {
    mockLeaderSnapshotFindUnique.mockResolvedValueOnce({
      id: 'snap_1',
      organizationId: 'org_same',
      shareCode: 'SYNC-SAME',
      isActive: true,
      organization: { id: 'org_same', name: 'Mon Organisation', slug: 'mon-org' },
    });

    await expect(
      cloneLeaderSnapshot({
        shareCode: 'SYNC-SAME',
        targetOrganizationId: 'org_same',
      }),
    ).rejects.toMatchObject({
      code: 'CANNOT_CLONE_OWN_ORG',
      status: 422,
    });
  });

  it('clones Funnels, Courses, Agents RAG with step remapping and strict zero-leak of private data', async () => {
    mockLeaderSnapshotFindUnique.mockResolvedValueOnce({
      id: 'snap_1',
      organizationId: 'org_leader',
      name: 'Plan 48h Élite',
      shareCode: 'SYNC-ABOU-48H',
      isActive: true,
      includeFunnels: true,
      includeAgents: true,
      includeCourses: true,
      organization: { id: 'org_leader', name: 'Leader Abidjan', slug: 'leader-abidjan' },
    });

    // 1. Course mock
    mockCourseFindMany.mockResolvedValueOnce([
      {
        id: 'crs_old_1',
        slug: 'plan-48h',
        title: 'Plan 48h Démarrage',
        description: 'Formation express',
        thumbnailUrl: null,
        accessType: 'FREE',
        priceXof: 0,
        requiredTag: null,
        isPublished: true,
        modules: [
          {
            id: 'mod_old_1',
            title: 'Module 1',
            position: 0,
            lessons: [
              {
                id: 'les_old_1',
                title: 'Introduction',
                position: 0,
                videoProvider: 'YOUTUBE',
                videoUrl: 'https://youtube.com/xyz',
                durationSec: 300,
                contentMd: null,
                attachmentUrl: null,
                isFreePreview: true,
              },
            ],
          },
        ],
      },
    ]);
    mockCourseFindUnique.mockResolvedValueOnce(null); // No slug collision
    mockCourseCreate.mockResolvedValueOnce({ id: 'crs_new_1' });
    mockCourseModuleCreate.mockResolvedValueOnce({ id: 'mod_new_1' });
    mockLessonCreate.mockResolvedValueOnce({ id: 'les_new_1' });

    // 2. Funnel mock with 2 steps and nextStepId routing
    mockFunnelFindMany.mockResolvedValueOnce([
      {
        id: 'fn_old_1',
        name: 'Tunnel Recrutement',
        slug: 'recrutement',
        type: 'LEAD_GEN',
        settings: { pixelId: '123' },
        steps: [
          {
            id: 'step_old_1',
            name: 'Page de Capture',
            slug: 'optin',
            stepType: 'OPTIN',
            position: 0,
            contentJson: [{ kind: 'hero' }],
            variantBJson: null,
            abSplitPercent: 50,
            nextStepId: 'step_old_2',
            altStepId: null,
            offers: [
              {
                id: 'off_old_1',
                offerType: 'MAIN',
                title: 'Accès Formation',
                description: 'Inclus',
                priceXof: 0,
                billingCycle: 'ONE_TIME',
                applyTag: 'PROSPECT',
                courseId: 'crs_old_1',
              },
            ],
          },
          {
            id: 'step_old_2',
            name: 'Page Remerciement',
            slug: 'merci',
            stepType: 'THANK_YOU',
            position: 1,
            contentJson: [{ kind: 'delivery_action' }],
            variantBJson: null,
            abSplitPercent: 50,
            nextStepId: null,
            altStepId: null,
            offers: [],
          },
        ],
      },
    ]);
    mockFunnelFindFirst.mockResolvedValueOnce(null); // No slug collision
    mockFunnelCreate.mockResolvedValueOnce({ id: 'fn_new_1' });
    mockFunnelStepCreate
      .mockResolvedValueOnce({ id: 'step_new_1' })
      .mockResolvedValueOnce({ id: 'step_new_2' });
    mockFunnelOfferCreate.mockResolvedValueOnce({ id: 'off_new_1' });

    // 3. Knowledge RAG & Agents mock
    mockKnowledgeFolderFindMany.mockResolvedValueOnce([
      {
        id: 'fld_old_1',
        name: 'Scripts de Closing',
        documents: [
          {
            id: 'doc_old_1',
            title: 'Reponses_Objections.pdf',
            type: 'PDF',
            sourceType: 'PDF',
            sourceUrl: 'https://cloudinary.com/doc.pdf',
            contentHash: 'hash123',
          },
        ],
      },
    ]);
    mockKnowledgeFolderCreate.mockResolvedValueOnce({ id: 'fld_new_1' });
    mockKnowledgeDocumentCreate.mockResolvedValueOnce({ id: 'doc_new_1' });
    mockExecuteRawUnsafe.mockResolvedValueOnce(1); // Copied chunks

    mockAiAgentFindMany.mockResolvedValueOnce([
      {
        id: 'ag_old_1',
        name: 'Closer WhatsApp',
        role: 'CLOSER',
        modelProvider: 'openrouter',
        modelId: 'deepseek/deepseek-chat',
        systemPrompt: 'Tu es un closer...',
        tone: 'CHALEUREUX',
        ragThreshold: 0.35,
        allowedTools: [],
        folderAccess: [{ folderId: 'fld_old_1' }],
      },
    ]);
    mockAiAgentCreate.mockResolvedValueOnce({ id: 'ag_new_1' });
    mockAgentKnowledgeAccessCreate.mockResolvedValueOnce({ id: 'aka_new_1' });
    mockLeaderSnapshotUpdate.mockResolvedValueOnce({ id: 'snap_1', cloneCount: 1 });

    const result = await cloneLeaderSnapshot({
      shareCode: 'sync-abou-48h', // Lowercase test
      targetOrganizationId: 'org_downline',
    });

    expect(result.ok).toBe(true);
    expect(result.summary.clonedFunnels).toBe(1);
    expect(result.summary.clonedCourses).toBe(1);
    expect(result.summary.clonedFolders).toBe(1);
    expect(result.summary.clonedAgents).toBe(1);

    // Verify nextStepId was remapped from old step 2 to new step 2
    expect(mockFunnelStepUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'step_new_1' },
        data: expect.objectContaining({
          nextStepId: 'step_new_2',
        }),
      }),
    );

    // Verify courseId on offer was remapped to new course id
    expect(mockFunnelOfferCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          courseId: 'crs_new_1',
        }),
      }),
    );

    // Verify AgentKnowledgeAccess remapped to new folder id
    expect(mockAgentKnowledgeAccessCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          agentId: 'ag_new_1',
          folderId: 'fld_new_1',
        }),
      }),
    );

    // Verify cloneCount incremented
    expect(mockLeaderSnapshotUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'snap_1' },
        data: { cloneCount: { increment: 1 } },
      }),
    );

    // GUARANTEE: NEVER CLONE PRIVATE DATA (Contacts, Orders, Wallets)
    expect(mockContactCreate).not.toHaveBeenCalled();
    expect(mockOrderCreate).not.toHaveBeenCalled();
    expect(mockWalletCreate).not.toHaveBeenCalled();
  });
});
