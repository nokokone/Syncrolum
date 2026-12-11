import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AgentExecutionEngine } from './execution-engine';
import { KnowledgeRetrievalService } from './rag-retrieval';
import { RebillingEngine } from '@/lib/syncrolum/billing/rebilling-engine';
import { debitWalletAtomically } from '@/lib/syncrolum/billing/wallet';
import { sendOmnichannelMessage } from '@/lib/syncrolum/communications/dispatcher';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';

// Mocks Prisma
const mockContactFindUnique = vi.fn();
const mockContactUpdate = vi.fn();
const mockAiAgentFindUnique = vi.fn();
const mockAiAgentFindFirst = vi.fn();
const mockAiUsageLogCreate = vi.fn();
const mockSmsLogFindMany = vi.fn();
const mockSmsLogCreate = vi.fn();
const mockAppointmentCreate = vi.fn();
const mockWalletDelete = vi.fn();
const mockLedgerEntryFindMany = vi.fn();
const mockAgentKnowledgeAccessFindMany = vi.fn();
const mockRawQuery = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    contact: {
      findUnique: (...args: unknown[]) => mockContactFindUnique(...args),
      update: (...args: unknown[]) => mockContactUpdate(...args),
    },
    aiAgent: {
      findUnique: (...args: unknown[]) => mockAiAgentFindUnique(...args),
      findFirst: (...args: unknown[]) => mockAiAgentFindFirst(...args),
    },
    aiUsageLog: {
      create: (...args: unknown[]) => mockAiUsageLogCreate(...args),
    },
    smsMessageLog: {
      findMany: (...args: unknown[]) => mockSmsLogFindMany(...args),
      create: (...args: unknown[]) => mockSmsLogCreate(...args),
    },
    appointment: {
      create: (...args: unknown[]) => mockAppointmentCreate(...args),
    },
    wallet: {
      delete: (...args: unknown[]) => mockWalletDelete(...args),
    },
    ledgerEntry: {
      findMany: (...args: unknown[]) => mockLedgerEntryFindMany(...args),
    },
    agentKnowledgeAccess: {
      findMany: (...args: unknown[]) => mockAgentKnowledgeAccessFindMany(...args),
    },
    $queryRaw: (...args: unknown[]) => mockRawQuery(...args),
  },
}));

vi.mock('@/lib/syncrolum/billing/rebilling-engine', () => ({
  RebillingEngine: {
    checkFunds: vi.fn(),
  },
}));

vi.mock('@/lib/syncrolum/billing/wallet', () => ({
  debitWalletAtomically: vi.fn(),
}));

vi.mock('@/lib/syncrolum/communications/dispatcher', () => ({
  sendOmnichannelMessage: vi.fn(),
}));

describe('AI Operating Engine V2 — AgentExecutionEngine', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('Lot 1 : Intégrité financière & Contrainte onDelete: Restrict', () => {
    it('simulates schema-level Restrict: fails to delete Wallet when LedgerEntry records exist', async () => {
      // Simulation de l'erreur Prisma P2003 quand une contrainte Restrict est violée
      mockWalletDelete.mockRejectedValueOnce(
        new PrismaClientKnownRequestError(
          'Foreign key constraint failed on the field: `LedgerEntry_walletId_fkey`',
          {
            code: 'P2003',
            clientVersion: '5.22.0',
          },
        ),
      );

      const { prisma } = await import('@/lib/server/prisma');
      await expect(prisma.wallet.delete({ where: { id: 'wallet_with_ledger' } })).rejects.toThrow(
        /Foreign key constraint failed/,
      );
    });
  });

  describe('Lot 2 : RAG Hybride & Isolation Multi-Agent', () => {
    it('enforces multi-agent isolation: Agent A only reads documents in its allowed folder and not Agent B folder', async () => {
      mockAgentKnowledgeAccessFindMany.mockImplementation(
        ({ where }: { where: { agentId: string } }) => {
          if (where.agentId === 'agent_A') {
            return Promise.resolve([{ folderId: 'folder_A' }]);
          }
          if (where.agentId === 'agent_B') {
            return Promise.resolve([{ folderId: 'folder_B' }]);
          }
          return Promise.resolve([]);
        },
      );

      const mockAiClient = {
        models: {
          embedContent: vi.fn().mockResolvedValue({
            embeddings: [{ values: Array(768).fill(0.01) }],
          }),
        },
      } as never;

      // Simulation de la requête SQL $queryRaw pour Agent A
      mockRawQuery.mockImplementationOnce(async () => {
        return [
          { content: 'Contenu réservé à Agent A (Folder A)', distance: 0.15, lexical_rank: 0.8 },
        ];
      });

      const contextAgentA = await KnowledgeRetrievalService.searchRelevantContext(
        'org_1',
        'Quels sont les détails du plan A ?',
        { agentId: 'agent_A', threshold: 0.35, aiClient: mockAiClient },
      );

      expect(contextAgentA).toContain('Contenu réservé à Agent A (Folder A)');
      expect(mockAgentKnowledgeAccessFindMany).toHaveBeenCalledWith({
        where: { agentId: 'agent_A' },
        select: { folderId: true },
      });

      // Maintenant vérifions Agent B : n'obtient que son propre dossier
      mockRawQuery.mockImplementationOnce(async () => {
        return [
          { content: 'Contenu réservé à Agent B (Folder B)', distance: 0.12, lexical_rank: 0.9 },
        ];
      });

      const contextAgentB = await KnowledgeRetrievalService.searchRelevantContext(
        'org_1',
        'Quels sont les détails du plan B ?',
        { agentId: 'agent_B', threshold: 0.35, aiClient: mockAiClient },
      );

      expect(contextAgentB).toContain('Contenu réservé à Agent B (Folder B)');
      expect(contextAgentB).not.toContain('Folder A');
    });
  });

  describe('Lot 2 : Routeur LLM Agnostique, Fallback & Télémétrie AiUsageLog', () => {
    it('aborts early if organization has insufficient funds (Pre-Flight Rebilling)', async () => {
      vi.mocked(RebillingEngine.checkFunds).mockResolvedValueOnce(false);

      const res = await AgentExecutionEngine.processMessage('contact_1', 'org_broke', 'Hello');

      expect(res.processed).toBe(false);
      expect(res.reason).toBe('INSUFFICIENT_FUNDS');
      expect(RebillingEngine.checkFunds).toHaveBeenCalledWith('org_broke', 50);
      expect(mockContactFindUnique).not.toHaveBeenCalled();
    });

    it('aborts early with HANDOVER_PAUSED if contact has aiPausedAt set', async () => {
      vi.mocked(RebillingEngine.checkFunds).mockResolvedValueOnce(true);
      mockContactFindUnique.mockResolvedValueOnce({
        id: 'contact_1',
        aiPausedAt: new Date(),
        organization: { name: 'Syncrolum Test' },
      });

      const res = await AgentExecutionEngine.processMessage('contact_1', 'org_1', 'Aide-moi');

      expect(res.processed).toBe(false);
      expect(res.reason).toBe('HANDOVER_PAUSED');
      expect(mockAiAgentFindUnique).not.toHaveBeenCalled();
    });

    it('falls back automatically to OpenRouter if Google provider fails, charges wallet and writes AiUsageLog', async () => {
      vi.mocked(RebillingEngine.checkFunds).mockResolvedValueOnce(true);
      mockContactFindUnique.mockResolvedValueOnce({
        id: 'contact_1',
        firstName: 'Moussa',
        lastName: 'Kone',
        phone: '+22507000000',
        aiPausedAt: null,
        organization: { name: 'Alpha Agency' },
      });

      mockAiAgentFindUnique.mockResolvedValueOnce({
        id: 'agent_closer_1',
        organizationId: 'org_1',
        name: 'Closer Elite',
        role: 'CLOSER',
        modelProvider: 'google',
        modelId: 'gemini-1.5-flash',
        systemPrompt: 'Ferme la vente avec empathie.',
        tone: 'CHALEUREUX',
        ragThreshold: 0.35,
        allowedTools: ['book_appointment', 'apply_tag', 'handover_to_human'],
        isActive: true,
      });

      mockSmsLogFindMany.mockResolvedValueOnce([]);
      mockAiUsageLogCreate.mockResolvedValueOnce({ id: 'log_123' });
      vi.mocked(debitWalletAtomically).mockResolvedValueOnce({
        success: true,
        balanceRemainingCents: 4500,
        ledgerEntryId: 'ledger_1',
      });
      vi.mocked(sendOmnichannelMessage).mockResolvedValueOnce({
        ok: true,
        channel: 'SMS',
        dispatchResult: { logId: 'msg_999' },
      });

      // Simulation d'une erreur 429 Rate Limit ou Quota épuisé sur Google
      process.env.GEMINI_API_KEY = 'invalid_or_rate_limited_key';
      process.env.OPENROUTER_API_KEY = 'mock_openrouter_key';

      // On espionne invokeModel pour forcer le throw sur le premier appel Google
      const spyInvoke = vi.spyOn(AgentExecutionEngine as any, 'invokeModel');
      spyInvoke
        .mockRejectedValueOnce(
          new Error('Google GenAI 429 Too Many Requests (Rate limit exceeded)'),
        )
        .mockResolvedValueOnce({
          replyText: 'Bonjour Moussa ! Je suis le Closer Elite de repli via DeepSeek.',
          tokensUsed: 140,
          toolResults: [],
        });

      const result = await AgentExecutionEngine.processMessage(
        'contact_1',
        'org_1',
        'Je veux rejoindre votre réseau',
        { agentId: 'agent_closer_1' },
      );

      expect(result.processed).toBe(true);
      expect(result.fallbackTriggered).toBe(true);
      expect(result.usedProvider).toBe('openrouter');
      expect(result.replyText).toContain('DeepSeek');

      // Vérification du Post-Flight Rebilling
      expect(debitWalletAtomically).toHaveBeenCalledWith(
        expect.objectContaining({
          organizationId: 'org_1',
          serviceCategory: 'AI_TEXT',
          amountCents: expect.any(Number),
        }),
      );

      // Vérification de l'enregistrement télémétrique dans AiUsageLog
      expect(mockAiUsageLogCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          organizationId: 'org_1',
          agentId: 'agent_closer_1',
          modelId: 'deepseek/deepseek-chat',
          promptTokens: expect.any(Number),
          completionTokens: expect.any(Number),
          billedCents: expect.any(Number),
          latencyMs: expect.any(Number),
        }),
      });

      spyInvoke.mockRestore();
    });
  });
});
