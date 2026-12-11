import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    aiAgent: {
      findFirst: vi.fn(),
    },
    contact: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
  },
}));

vi.mock('../../_helpers', () => ({
  requireUserAndOrg: vi.fn(),
  jsonError: vi.fn((code: string, status: number, message: string) =>
    NextResponse.json({ ok: false, error: { code, message } }, { status }),
  ),
}));

vi.mock('@/lib/syncrolum/ai/execution-engine', () => ({
  AgentExecutionEngine: {
    processMessage: vi.fn(),
  },
}));

import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '../../_helpers';
import { AgentExecutionEngine } from '@/lib/syncrolum/ai/execution-engine';
import { POST } from './route';

describe('POST /api/syncrolum/ai/playground', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejette les requêtes non authentifiées (401)', async () => {
    vi.mocked(requireUserAndOrg).mockResolvedValueOnce(
      NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 }) as never,
    );

    const req = new NextRequest('http://localhost:3003/api/syncrolum/ai/playground', {
      method: 'POST',
      body: JSON.stringify({ agentId: 'agent-1', message: 'Hello' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('renvoie 404 si l’agent n’existe pas dans l’organisation', async () => {
    vi.mocked(requireUserAndOrg).mockResolvedValueOnce({
      userId: 'user-1',
      organizationId: 'org-1',
    } as never);

    vi.mocked(prisma.aiAgent.findFirst).mockResolvedValueOnce(null);

    const req = new NextRequest('http://localhost:3003/api/syncrolum/ai/playground', {
      method: 'POST',
      body: JSON.stringify({ agentId: 'unknown-agent', message: 'Hello' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(404);
  });

  it('exécute la simulation avec dryRun: true et renvoie le diagnostic X-Ray', async () => {
    vi.mocked(requireUserAndOrg).mockResolvedValueOnce({
      userId: 'user-1',
      organizationId: 'org-1',
    } as never);

    vi.mocked(prisma.aiAgent.findFirst).mockResolvedValueOnce({
      id: 'agent-1',
      organizationId: 'org-1',
      name: 'Closer Élite',
      modelId: 'deepseek/deepseek-chat',
      modelProvider: 'openrouter',
    } as never);

    vi.mocked(prisma.contact.findFirst).mockResolvedValueOnce({
      id: 'contact-test-1',
      organizationId: 'org-1',
      phone: '+22500000000',
    } as never);

    vi.mocked(AgentExecutionEngine.processMessage).mockResolvedValueOnce({
      replyText: 'Voici les détails du pack MLM 48h.',
      relevantContext:
        'Extrait 1 : Le pack coûte 50 000 XOF.\n\n---\n\nExtrait 2 : Inclut 3 produits.',
      toolCalls: [{ toolName: 'apply_tag', arguments: { tag: 'INTERESTED_PACK' } }],
      tokensUsed: 145,
      billedCents: 20,
      usedModel: 'deepseek/deepseek-chat',
      usedProvider: 'openrouter',
      fallbackTriggered: false,
    } as never);

    const req = new NextRequest('http://localhost:3003/api/syncrolum/ai/playground', {
      method: 'POST',
      body: JSON.stringify({ agentId: 'agent-1', message: 'Parle-moi du pack' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.reply).toBe('Voici les détails du pack MLM 48h.');
    expect(data.sources).toHaveLength(2);
    expect(data.simulatedTools).toHaveLength(1);
    expect(data.usage.modelId).toBe('deepseek/deepseek-chat');
    expect(data.usage.tokens).toBe(145);

    // Vérifie que l'exécution a bien été invoquée avec dryRun: true
    expect(AgentExecutionEngine.processMessage).toHaveBeenCalledWith(
      'contact-test-1',
      'org-1',
      'Parle-moi du pack',
      expect.objectContaining({
        agentId: 'agent-1',
        dryRun: true,
      }),
    );
  });
});
