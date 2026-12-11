import { describe, it, expect, vi, beforeEach } from 'vitest';
import { prismaMock } from '@/test-utils/prisma-mock';
import { mockNextCookies } from '@/test-utils/mock-cookies';
import { NextRequest } from 'next/server';

mockNextCookies();

// Mock requireUserAndOrg
vi.mock('@/app/api/syncrolum/_helpers', () => ({
  requireUserAndOrg: vi.fn().mockResolvedValue({
    userId: 'user_test_123',
    organizationId: 'org_test_123',
    memberRole: 'OWNER',
  }),
}));

// Mock web-parser assertSafePublicUrl
vi.mock('@/lib/syncrolum/ai/parsers/web-parser', () => ({
  assertSafePublicUrl: vi.fn().mockImplementation((url: string) => {
    if (url.includes('127.0.0.1') || url.includes('localhost') || url.includes('169.254.169.254')) {
      throw new Error('SSRF_ATTEMPT');
    }
    return Promise.resolve(url);
  }),
  parseWebPage: vi.fn().mockResolvedValue({
    text: 'Contenu extrait de la page web sécurisée.',
    title: 'Titre de la page',
    headings: ['Section 1', 'Section 2'],
  }),
}));

// Mock KnowledgeIngestionService
vi.mock('@/lib/syncrolum/ai/rag-ingestion', () => ({
  KnowledgeIngestionService: {
    ingestDocument: vi.fn().mockResolvedValue({
      success: true,
      documentId: 'doc_123',
      chunksCount: 4,
    }),
  },
}));

import { GET as getAgents, POST as createAgent } from '../agents/route';
import { GET as getSources, POST as createSource } from '../knowledge-base/sources/route';
import { GET as getVoiceAgents, POST as createVoiceAgent } from '../voice-agents/route';
import { POST as simulateVoiceCall } from '../voice-agents/simulate-call/route';
import { GET as getContentLogs, POST as createContentLog } from '../content-ai/route';
import { GET as getTemplates } from '../templates/route';

describe('Hub AI Agents V3 — API Routes & Business Logic', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$executeRaw.mockResolvedValue(1);
  });

  describe('1. Agents Studio API (/api/syncrolum/ai-agents/agents)', () => {
    it('creates an agent with executionMode, isPrimary, and initialMessage', async () => {
      const mockCreatedAgent = {
        id: 'agent_abc',
        organizationId: 'org_test_123',
        name: 'Closer WhatsApp Principal',
        role: 'CLOSER',
        modelProvider: 'openrouter',
        modelId: 'deepseek/deepseek-chat',
        systemPrompt: 'Tu es un closer d’élite.',
        tone: 'CHALEUREUX',
        ragThreshold: 0.35,
        allowedTools: ['book_appointment', 'apply_tag'],
        isActive: true,
        creationMode: 'GUIDED_FORM',
        executionMode: 'AUTO_PILOT',
        isPrimary: true,
        channels: ['WHATSAPP', 'CHAT'],
        waitTimeSeconds: 3,
        initialMessage: 'Bonjour ! Comment puis-je vous accompagner aujourd’hui ?',
        collectFieldsJson: { name: true, email: true, phone: true },
        customGoalsJson: [{ goal: 'Budget d’investissement', skipIfFilled: true }],
        fallbackNotifyJson: { email: 'support@syncrolum.com' },
        createdAt: new Date(),
        updatedAt: new Date(),
        brandVoiceId: null,
      };

      prismaMock.aiAgent.updateMany.mockResolvedValue({ count: 1 });
      prismaMock.aiAgent.create.mockResolvedValue(mockCreatedAgent);
      prismaMock.aiAgent.findUnique.mockResolvedValue(mockCreatedAgent);

      const req = new NextRequest('http://localhost/api/syncrolum/ai-agents/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Closer WhatsApp Principal',
          role: 'CLOSER',
          modelProvider: 'openrouter',
          modelId: 'deepseek/deepseek-chat',
          systemPrompt: 'Tu es un closer d’élite.',
          tone: 'CHALEUREUX',
          ragThreshold: 0.35,
          allowedTools: ['book_appointment', 'apply_tag'],
          isActive: true,
          creationMode: 'GUIDED_FORM',
          executionMode: 'AUTO_PILOT',
          isPrimary: true,
          channels: ['WHATSAPP', 'CHAT'],
          waitTimeSeconds: 3,
          initialMessage: 'Bonjour ! Comment puis-je vous accompagner aujourd’hui ?',
          collectFieldsJson: { name: true, email: true, phone: true },
          customGoalsJson: [{ goal: 'Budget d’investissement', skipIfFilled: true }],
          fallbackNotifyJson: { email: 'support@syncrolum.com' },
        }),
      });

      const res = await createAgent(req);
      const data = await res.json();

      expect(res.status).toBe(201);
      expect(data.ok).toBe(true);
      expect(data.agent.name).toBe('Closer WhatsApp Principal');
      expect(data.agent.isPrimary).toBe(true);
      expect(data.agent.executionMode).toBe('AUTO_PILOT');

      // Doit réinitialiser les autres agents primaires de la même organisation
      expect(prismaMock.aiAgent.updateMany).toHaveBeenCalledWith({
        where: { organizationId: 'org_test_123', isPrimary: true },
        data: { isPrimary: false },
      });
    });

    it('rejects agent creation if initialMessage exceeds 300 characters', async () => {
      const longMessage = 'A'.repeat(305);
      const req = new NextRequest('http://localhost/api/syncrolum/ai-agents/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Agent Invalide',
          role: 'CLOSER',
          systemPrompt: 'Prompt valide',
          initialMessage: longMessage,
        }),
      });

      const res = await createAgent(req);
      const data = await res.json();

      expect(res.status).toBe(400);
      expect(data.ok).toBe(false);
      expect(data.error).toBe('VALIDATION_ERROR');
    });

    it('lists agents for the authenticated organization only', async () => {
      prismaMock.aiAgent.findMany.mockResolvedValue([]);

      const req = new NextRequest('http://localhost/api/syncrolum/ai-agents/agents');
      const res = await getAgents(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.ok).toBe(true);
      expect(prismaMock.aiAgent.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { organizationId: 'org_test_123' },
        }),
      );
    });
  });

  describe('2. Knowledge Base Sources API (/api/syncrolum/ai-agents/knowledge-base/sources)', () => {
    it('creates a structured FAQ pair with <= 1000 characters validation', async () => {
      const mockDoc = {
        id: 'doc_faq_1',
        organization_id: 'org_test_123',
        folderId: null,
        title: 'Q: Quel est le montant minimum ?',
        type: 'FAQ_MANUELLE',
        sourceType: 'FAQ',
        sourceUrl: null,
        contentHash: null,
        question: 'Quel est le montant minimum ?',
        answer: 'Le montant minimum est de 50 000 FCFA.',
        status: 'READY',
        errorMessage: null,
        created_at: new Date(),
        updated_at: new Date(),
      };

      prismaMock.knowledgeDocument.create.mockResolvedValue(mockDoc);

      const req = new NextRequest(
        'http://localhost/api/syncrolum/ai-agents/knowledge-base/sources',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sourceType: 'QA',
            question: 'Quel est le montant minimum ?',
            answer: 'Le montant minimum est de 50 000 FCFA.',
          }),
        },
      );

      const res = await createSource(req);
      const data = await res.json();

      expect(res.status).toBe(201);
      expect(data.ok).toBe(true);
      expect(data.document.question).toBe('Quel est le montant minimum ?');
    });

    it('rejects FAQ pair when question or answer exceeds 1000 characters', async () => {
      const longText = 'Q'.repeat(1005);
      const req = new NextRequest(
        'http://localhost/api/syncrolum/ai-agents/knowledge-base/sources',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sourceType: 'QA',
            question: longText,
            answer: 'Réponse valide',
          }),
        },
      );

      const res = await createSource(req);
      const data = await res.json();

      expect(res.status).toBe(400);
      expect(data.ok).toBe(false);
      expect(data.error).toBe('VALIDATION_ERROR');
    });

    it('blocks SSRF attempt when submitting a private IP to the Web Crawler', async () => {
      const req = new NextRequest(
        'http://localhost/api/syncrolum/ai-agents/knowledge-base/sources',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sourceType: 'WEB',
            sourceUrl: 'http://169.254.169.254/latest/meta-data/',
          }),
        },
      );

      const res = await createSource(req);
      const data = await res.json();

      expect(res.status).toBe(400);
      expect(data.ok).toBe(false);
      expect(data.message).toBe('URL_BLOCKED_SSRF');
    });
  });

  describe('3. Voice AI Agents API (/api/syncrolum/ai-agents/voice-agents)', () => {
    it('creates a Voice AI agent with voiceProfile and greetingMessage', async () => {
      const mockVoiceAgent = {
        id: 'voice_1',
        organizationId: 'org_test_123',
        name: 'Standardiste Vocal',
        greetingMessage: 'Bonjour, vous êtes bien chez Syncrolum.',
        voiceProfile: 'Alloy',
        language: 'fr-FR',
        phoneNumber: '+2250700000000',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      prismaMock.voiceAiAgent.create.mockResolvedValue(mockVoiceAgent);

      const req = new NextRequest('http://localhost/api/syncrolum/ai-agents/voice-agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Standardiste Vocal',
          greetingMessage: 'Bonjour, vous êtes bien chez Syncrolum.',
          voiceProfile: 'Alloy',
          language: 'fr-FR',
          phoneNumber: '+2250700000000',
          isActive: true,
        }),
      });

      const res = await createVoiceAgent(req);
      const data = await res.json();

      expect(res.status).toBe(201);
      expect(data.ok).toBe(true);
      expect(data.agent.voiceProfile).toBe('Alloy');
    });

    it('simulates a live voice call with simulated latency and transcription', async () => {
      prismaMock.voiceAiAgent.findFirst.mockResolvedValue({
        id: 'voice_1',
        organizationId: 'org_test_123',
        name: 'Standardiste Vocal',
        greetingMessage: 'Bonjour !',
        voiceProfile: 'Alloy',
        language: 'fr-FR',
        phoneNumber: null,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const req = new NextRequest(
        'http://localhost/api/syncrolum/ai-agents/voice-agents/simulate-call',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            voiceAgentId: 'voice_1',
            callerSpeech: 'Bonjour, quels sont vos horaires ?',
          }),
        },
      );

      const res = await simulateVoiceCall(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.ok).toBe(true);
      expect(data.transcription).toBeDefined();
      expect(data.latencyMs).toBeGreaterThan(0);
      expect(data.audioWaveform).toBeInstanceOf(Array);
    });
  });

  describe('4. Content AI API & Templates Catalog', () => {
    it('creates content generation log and calculates XOF cost', async () => {
      const mockLog = {
        id: 'log_1',
        organizationId: 'org_test_123',
        kind: 'TEXT',
        sourceModule: 'SOCIAL_PLANNER',
        promptSummary: '3 accroches percutantes',
        outputPreview: 'Voici 3 accroches...',
        tokensOrVariations: 350,
        costXof: 12.5,
        createdAt: new Date(),
      };

      prismaMock.aiContentGenerationLog.create.mockResolvedValue(mockLog);

      const req = new NextRequest('http://localhost/api/syncrolum/ai-agents/content-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'TEXT',
          sourceModule: 'SOCIAL_PLANNER',
          promptSummary: '3 accroches percutantes',
          outputPreview: 'Voici 3 accroches...',
          tokensOrVariations: 350,
        }),
      });

      const res = await createContentLog(req);
      const data = await res.json();

      expect(res.status).toBe(201);
      expect(data.ok).toBe(true);
      expect(data.log.kind).toBe('TEXT');
      expect(data.log.costXof).toBeGreaterThan(0);
    });

    it('returns the templates catalog with normalized channel types', async () => {
      const req = new NextRequest('http://localhost/api/syncrolum/ai-agents/templates');
      const res = await getTemplates(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.ok).toBe(true);
      expect(data.templates.length).toBeGreaterThan(0);
      const firstTpl = data.templates[0];
      expect(firstTpl.type).toMatch(/CONVERSATION|VOICE/);
      expect(firstTpl.channels).toBeInstanceOf(Array);
    });
  });
});
