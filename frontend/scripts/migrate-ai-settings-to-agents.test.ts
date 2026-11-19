import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  buildLegacySystemPrompt,
  OBJECTIVE_TO_ROLE,
  runAiSettingsMigration,
} from '../prisma/scripts/migrate-ai-settings-to-agents';

describe('migrate-ai-settings-to-agents (Unit Tests)', () => {
  describe('buildLegacySystemPrompt', () => {
    it('generates a standard prompt with default name, tone and objective', () => {
      const prompt = buildLegacySystemPrompt({});
      expect(prompt).toContain('Tu es Assistant Virtuel');
      expect(prompt).toContain('Ton de communication : CHALEUREUX.');
      expect(prompt).toContain('Objectif principal : PLAN_48H.');
      expect(prompt).toContain('handover_to_human');
      expect(prompt).not.toContain('Règles spécifiques');
    });

    it('injects customized agentName, tone, objective and customRules', () => {
      const prompt = buildLegacySystemPrompt({
        agentName: 'Mamadou Closer',
        tone: 'DIRECT',
        objective: 'CALL',
        customRules: 'Prix toujours en XOF. Jamais de promesse de gain.',
      });

      expect(prompt).toContain('Tu es Mamadou Closer');
      expect(prompt).toContain('Ton de communication : DIRECT.');
      expect(prompt).toContain('Objectif principal : CALL.');
      expect(prompt).toContain('Règles spécifiques de l\'organisation :');
      expect(prompt).toContain('Prix toujours en XOF. Jamais de promesse de gain.');
    });
  });

  describe('OBJECTIVE_TO_ROLE Mapping', () => {
    it('correctly maps legacy objectives to V2 AgentRoles', () => {
      expect(OBJECTIVE_TO_ROLE['PLAN_48H']).toBe('TRAINING');
      expect(OBJECTIVE_TO_ROLE['CALL']).toBe('CLOSER');
      expect(OBJECTIVE_TO_ROLE['FAQ']).toBe('SUPPORT');
    });
  });

  describe('runAiSettingsMigration Logic & Idempotence', () => {
    const mockTx = {
      aiAgent: {
        create: vi.fn(),
      },
      knowledgeFolder: {
        findFirst: vi.fn(),
        create: vi.fn(),
      },
      knowledgeDocument: {
        updateMany: vi.fn(),
      },
      agentKnowledgeAccess: {
        create: vi.fn(),
      },
    };

    const mockPrisma = {
      organization: {
        findMany: vi.fn(),
      },
      $transaction: vi.fn(async (cb: (tx: typeof mockTx) => Promise<unknown>) => {
        return cb(mockTx);
      }),
    };

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('idempotence: skips organizations that already have an AiAgent', async () => {
      mockPrisma.organization.findMany.mockResolvedValueOnce([
        {
          id: 'org_already_migrated',
          name: 'Org Déjà Migrée',
          ai_settings: { isAiEnabled: true },
          _count: { aiAgents: 1 }, // Déjà un agent
        },
      ]);

      const result = await runAiSettingsMigration(mockPrisma as never);

      expect(result.analyzedCount).toBe(1);
      expect(result.migratedCount).toBe(0);
      expect(result.skippedCount).toBe(1);
      expect(result.errorCount).toBe(0);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('dry-run mode: plans migration without executing any transactions', async () => {
      mockPrisma.organization.findMany.mockResolvedValueOnce([
        {
          id: 'org_unmigrated',
          name: 'Org Sans Agent',
          ai_settings: { isAiEnabled: true, agentName: 'Bot Pro' },
          _count: { aiAgents: 0 },
        },
      ]);

      const result = await runAiSettingsMigration(mockPrisma as never, { isDryRun: true });

      expect(result.analyzedCount).toBe(1);
      expect(result.migratedCount).toBe(1);
      expect(result.skippedCount).toBe(0);
      expect(result.errorCount).toBe(0);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('migrates organization atomicity: creates agent, folder, attaches docs and sets permissions', async () => {
      mockPrisma.organization.findMany.mockResolvedValueOnce([
        {
          id: 'org_123',
          name: 'Impact Network Abidjan',
          ai_settings: {
            isAiEnabled: true,
            agentName: 'Closer WhatsApp',
            objective: 'CALL',
            tone: 'DIRECT',
            customRules: 'Règles strictes',
          },
          _count: { aiAgents: 0 },
        },
      ]);

      mockTx.aiAgent.create.mockResolvedValueOnce({ id: 'agent_abc' });
      mockTx.knowledgeFolder.findFirst.mockResolvedValueOnce(null); // Pas de dossier existant
      mockTx.knowledgeFolder.create.mockResolvedValueOnce({ id: 'folder_def' });
      mockTx.knowledgeDocument.updateMany.mockResolvedValueOnce({ count: 5 });
      mockTx.agentKnowledgeAccess.create.mockResolvedValueOnce({ id: 'access_ghi' });

      const result = await runAiSettingsMigration(mockPrisma as never);

      expect(result.migratedCount).toBe(1);
      expect(result.errorCount).toBe(0);

      // 1. Vérification agent
      expect(mockTx.aiAgent.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          organizationId: 'org_123',
          name: 'Closer WhatsApp',
          role: 'CLOSER',
          modelProvider: 'openrouter',
          modelId: 'google/gemini-2.0-flash-001',
          tone: 'DIRECT',
          ragThreshold: 0.35,
          allowedTools: ['book_appointment', 'apply_tag', 'handover_to_human'],
          isActive: true,
        }),
      });

      // 2. Vérification dossier créé
      expect(mockTx.knowledgeFolder.create).toHaveBeenCalledWith({
        data: {
          organizationId: 'org_123',
          name: 'Base Générale',
        },
      });

      // 3. Vérification rattachement documents orphelins
      expect(mockTx.knowledgeDocument.updateMany).toHaveBeenCalledWith({
        where: { organization_id: 'org_123', folderId: null },
        data: { folderId: 'folder_def' },
      });

      // 4. Vérification liaison permission
      expect(mockTx.agentKnowledgeAccess.create).toHaveBeenCalledWith({
        data: {
          agentId: 'agent_abc',
          folderId: 'folder_def',
        },
      });
    });

    it('reuses existing "Base Générale" folder if already present', async () => {
      mockPrisma.organization.findMany.mockResolvedValueOnce([
        {
          id: 'org_existing_folder',
          name: 'Org Avec Dossier',
          ai_settings: {},
          _count: { aiAgents: 0 },
        },
      ]);

      mockTx.aiAgent.create.mockResolvedValueOnce({ id: 'agent_new' });
      mockTx.knowledgeFolder.findFirst.mockResolvedValueOnce({ id: 'folder_already_here' });

      const result = await runAiSettingsMigration(mockPrisma as never);

      expect(result.migratedCount).toBe(1);
      expect(mockTx.knowledgeFolder.create).not.toHaveBeenCalled();
      expect(mockTx.knowledgeDocument.updateMany).toHaveBeenCalledWith({
        where: { organization_id: 'org_existing_folder', folderId: null },
        data: { folderId: 'folder_already_here' },
      });
      expect(mockTx.agentKnowledgeAccess.create).toHaveBeenCalledWith({
        data: {
          agentId: 'agent_new',
          folderId: 'folder_already_here',
        },
      });
    });

    it('isolates errors per organization without stopping the batch', async () => {
      mockPrisma.organization.findMany.mockResolvedValueOnce([
        {
          id: 'org_fail',
          name: 'Org Défaillante',
          ai_settings: {},
          _count: { aiAgents: 0 },
        },
        {
          id: 'org_success',
          name: 'Org Réussie',
          ai_settings: {},
          _count: { aiAgents: 0 },
        },
      ]);

      // Premier échec
      mockPrisma.$transaction
        .mockRejectedValueOnce(new Error('Erreur de verrou SQL'))
        // Deuxième succès
        .mockImplementationOnce(async (cb: (tx: typeof mockTx) => Promise<unknown>) => {
          mockTx.aiAgent.create.mockResolvedValueOnce({ id: 'agent_2' });
          mockTx.knowledgeFolder.findFirst.mockResolvedValueOnce({ id: 'folder_2' });
          return cb(mockTx);
        });

      const result = await runAiSettingsMigration(mockPrisma as never);

      expect(result.analyzedCount).toBe(2);
      expect(result.migratedCount).toBe(1);
      expect(result.errorCount).toBe(1);
    });
  });
});
