import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SyncrolumAIAgent } from './gemini-agent';
import { sendOmnichannelMessage } from '@/lib/syncrolum/communications/dispatcher';

const mockOrgFindUnique = vi.fn();
const mockContactFindUnique = vi.fn();
const mockContactUpdate = vi.fn();
const mockSmsLogFindMany = vi.fn();
const mockSmsLogCreate = vi.fn();
const mockAppointmentCreate = vi.fn();
const mockSearchRelevantContext = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    organization: {
      findUnique: (...args: unknown[]) => mockOrgFindUnique(...args),
    },
    contact: {
      findUnique: (...args: unknown[]) => mockContactFindUnique(...args),
      update: (...args: unknown[]) => mockContactUpdate(...args),
    },
    smsMessageLog: {
      findMany: (...args: unknown[]) => mockSmsLogFindMany(...args),
      create: (...args: unknown[]) => mockSmsLogCreate(...args),
    },
    appointment: {
      create: (...args: unknown[]) => mockAppointmentCreate(...args),
    },
  },
}));

vi.mock('@/lib/syncrolum/communications/dispatcher', () => ({
  sendOmnichannelMessage: vi.fn(),
}));

vi.mock('./rag-retrieval', () => ({
  KnowledgeRetrievalService: {
    searchRelevantContext: (...args: unknown[]) => mockSearchRelevantContext(...args),
  },
}));

describe('SyncrolumAIAgent (Gemini 1.5 Flash Tool Calling)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetAllMocks();
    process.env = { ...originalEnv };
    mockSearchRelevantContext.mockResolvedValue('');
    mockSmsLogFindMany.mockResolvedValue([]);
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('exposes strict function declarations for CRM Tool Calling', () => {
    const tools = SyncrolumAIAgent.getAgentTools();
    expect(tools).toHaveLength(1);
    const decls = tools[0]!.functionDeclarations;
    expect(decls).toHaveLength(3);

    const names = decls.map((d) => d.name);
    expect(names).toContain('book_appointment');
    expect(names).toContain('apply_tag');
    expect(names).toContain('handover_to_human');
  });

  it('aborts silently if AI is disabled in organization ai_settings', async () => {
    mockOrgFindUnique.mockResolvedValueOnce({
      id: 'org_disabled',
      name: 'Réseau Test',
      ai_settings: { isAiEnabled: false },
    });

    const res = await SyncrolumAIAgent.processInboundConversation(
      'c_1',
      'org_disabled',
      'Bonjour',
    );

    expect(res.processed).toBe(false);
    expect(res.reason).toBe('AI_DISABLED');
    expect(mockContactFindUnique).not.toHaveBeenCalled();
  });

  it('aborts silently if contact has handover_to_human active (aiPausedAt)', async () => {
    mockOrgFindUnique.mockResolvedValueOnce({
      id: 'org_active',
      name: 'Réseau Dynace',
      ai_settings: { isAiEnabled: true },
    });

    mockContactFindUnique.mockResolvedValueOnce({
      id: 'c_paused',
      firstName: 'Kouassi',
      aiPausedAt: new Date(),
    });

    const res = await SyncrolumAIAgent.processInboundConversation(
      'c_paused',
      'org_active',
      'Je veux parler à un responsable',
    );

    expect(res.processed).toBe(false);
    expect(res.reason).toBe('HANDOVER_PAUSED');
  });

  it('queries KnowledgeRetrievalService and injects relevant RAG context into conversation', async () => {
    mockOrgFindUnique.mockResolvedValueOnce({
      id: 'org_active',
      name: 'Dynace Global CI',
      ai_settings: { isAiEnabled: true, agentName: 'Assistant Closer' },
    });

    mockContactFindUnique.mockResolvedValueOnce({
      id: 'c_lead_1',
      firstName: 'Awa',
      phone: '+2250700000000',
      aiPausedAt: null,
    });

    mockSearchRelevantContext.mockResolvedValueOnce(
      'Grille Tarifaire 2026 : Le Pack Leader coûte 250 000 FCFA avec 10 boîtes de complément.',
    );

    const res = await SyncrolumAIAgent.processInboundConversation(
      'c_lead_1',
      'org_active',
      'Quel est le prix du Pack Leader ?',
    );

    expect(res.processed).toBe(true);
    expect(mockSearchRelevantContext).toHaveBeenCalledWith(
      'org_active',
      'Quel est le prix du Pack Leader ?',
    );
    expect(res.relevantContext).toBe(
      'Grille Tarifaire 2026 : Le Pack Leader coûte 250 000 FCFA avec 10 boîtes de complément.',
    );
  });

  it('handles RAG search errors gracefully without crashing the reasoning loop', async () => {
    mockOrgFindUnique.mockResolvedValueOnce({
      id: 'org_active',
      name: 'Dynace Global CI',
      ai_settings: { isAiEnabled: true },
    });

    mockContactFindUnique.mockResolvedValueOnce({
      id: 'c_lead_2',
      phone: '+2250700000000',
      aiPausedAt: null,
    });

    mockSearchRelevantContext.mockRejectedValueOnce(new Error('pgvector connection timeout'));

    const res = await SyncrolumAIAgent.processInboundConversation(
      'c_lead_2',
      'org_active',
      'Comment rejoindre le réseau ?',
    );

    expect(res.processed).toBe(true);
    expect(res.relevantContext).toBe('');
  });

  describe('executeToolCall', () => {
    it('executes apply_tag and persists new tag in Contact and logs in SmsMessageLog', async () => {
      mockContactFindUnique.mockResolvedValueOnce({
        id: 'c_tag',
        tags: ['LEAD'],
      });
      mockContactUpdate.mockResolvedValueOnce({
        id: 'c_tag',
        tags: ['LEAD', 'QUALIFIE'],
      });
      mockSmsLogCreate.mockResolvedValueOnce({ id: 'log_tag' });

      const res = await SyncrolumAIAgent.executeToolCall(
        {
          name: 'apply_tag',
          args: { tagName: 'QUALIFIE' },
        },
        'c_tag',
        'org_1',
        '+2250700000000',
      );

      expect(res.success).toBe(true);
      expect(res.tool).toBe('apply_tag');
      expect(mockContactUpdate).toHaveBeenCalledWith({
        where: { id: 'c_tag' },
        data: { tags: ['LEAD', 'QUALIFIE'] },
      });
      expect(mockSmsLogCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            body: '[IA] Tag QUALIFIE appliqué.',
          }),
        }),
      );
    });

    it('executes book_appointment, creates Appointment in DB and sends SMS confirmation', async () => {
      mockAppointmentCreate.mockResolvedValueOnce({
        id: 'apt_123',
        status: 'CONFIRMED',
      });
      vi.mocked(sendOmnichannelMessage).mockResolvedValueOnce({
        ok: true,
        channel: 'SMS',
        dispatchResult: { ok: true, logId: 'log_apt' },
      });

      const res = await SyncrolumAIAgent.executeToolCall(
        {
          name: 'book_appointment',
          args: {
            datetimeIso: '2026-11-20T15:00:00Z',
            durationMinutes: 45,
          },
        },
        'c_apt',
        'org_1',
        '+2250700000000',
      );

      expect(res.success).toBe(true);
      expect(res.tool).toBe('book_appointment');
      expect(mockAppointmentCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          contactId: 'c_apt',
          organizationId: 'org_1',
          status: 'CONFIRMED',
          title: 'Rendez-vous Découverte (Planifié par IA)',
        }),
      });

      expect(sendOmnichannelMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          organizationId: 'org_1',
          contactId: 'c_apt',
          channel: 'SMS',
          body: expect.stringContaining('votre rendez-vous est confirmé'),
        }),
      );
    });

    it('executes handover_to_human and sets aiPausedAt on Contact', async () => {
      mockContactUpdate.mockResolvedValueOnce({
        id: 'c_handover',
        aiPausedAt: new Date(),
      });
      mockSmsLogCreate.mockResolvedValueOnce({ id: 'log_handover' });

      const res = await SyncrolumAIAgent.executeToolCall(
        {
          name: 'handover_to_human',
          args: { reason: 'Question juridique sur le contrat' },
        },
        'c_handover',
        'org_1',
        '+2250700000000',
      );

      expect(res.success).toBe(true);
      expect(res.tool).toBe('handover_to_human');
      expect(mockContactUpdate).toHaveBeenCalledWith({
        where: { id: 'c_handover' },
        data: { aiPausedAt: expect.any(Date) },
      });
      expect(mockSmsLogCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            body: expect.stringContaining('Question juridique sur le contrat'),
          }),
        }),
      );
    });
  });
});
