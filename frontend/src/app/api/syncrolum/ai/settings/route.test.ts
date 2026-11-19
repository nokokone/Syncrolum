import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockFindUnique = vi.fn();
const mockUpdate = vi.fn();
const mockRequireUserAndOrg = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    organization: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
    },
  },
}));

vi.mock('../../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number) =>
    NextResponse.json({ ok: false, error: code }, { status }),
}));

describe('/api/syncrolum/ai/settings route', () => {
  beforeEach(() => {
    mockFindUnique.mockReset();
    mockUpdate.mockReset();
    mockRequireUserAndOrg.mockReset();
  });

  it('GET returns default AI settings when organization has none', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_1',
      organizationId: 'org_1',
    });

    mockFindUnique.mockResolvedValueOnce({
      id: 'org_1',
      name: 'Réseau Dynace',
      ai_settings: null,
    });

    const { GET } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/ai/settings');
    const res = await GET(req);

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.settings.isEnabled).toBe(false);
    expect(json.settings.agentName).toBe('Assistant Virtuel');
    expect(json.settings.tone).toBe('CHALEUREUX');
  });

  it('GET returns configured AI settings when present', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_1',
      organizationId: 'org_1',
    });

    mockFindUnique.mockResolvedValueOnce({
      id: 'org_1',
      name: 'Réseau Dynace',
      ai_settings: {
        isEnabled: true,
        agentName: 'Sarah Closer',
        tone: 'PRO',
        objective: 'CALL',
        customRules: 'Ne pas donner de fausses promesses.',
      },
    });

    const { GET } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/ai/settings');
    const res = await GET(req);

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.settings.isEnabled).toBe(true);
    expect(json.settings.agentName).toBe('Sarah Closer');
    expect(json.settings.tone).toBe('PRO');
    expect(json.settings.objective).toBe('CALL');
  });

  it('PATCH updates AI settings and persists to database', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_1',
      organizationId: 'org_1',
    });

    const updatedData = {
      isEnabled: true,
      agentName: 'Alex',
      tone: 'DIRECT',
      objective: 'PLAN_48H',
      customRules: 'Aller droit au but.',
    };

    mockUpdate.mockResolvedValueOnce({
      id: 'org_1',
      ai_settings: updatedData,
    });

    const { PATCH } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/ai/settings', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(updatedData),
    });

    const res = await PATCH(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.settings.agentName).toBe('Alex');

    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: 'org_1' },
      data: {
        ai_settings: updatedData,
      },
      select: { id: true, ai_settings: true },
    });
  });

  it('PATCH rejects invalid tone with 400', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_1',
      organizationId: 'org_1',
    });

    const { PATCH } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/ai/settings', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        isEnabled: true,
        agentName: 'Alex',
        tone: 'INVALID_TONE',
        objective: 'PLAN_48H',
        customRules: 'Rule',
      }),
    });

    const res = await PATCH(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe('VALIDATION_FAILED');
  });
});
