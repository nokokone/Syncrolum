import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockContactFindFirst = vi.fn();
const mockContactUpdate = vi.fn();
const mockContactDelete = vi.fn();

vi.mock('../../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) =>
    NextResponse.json({ error: code, message: message ?? code }, { status }),
  pickDefined: (obj: Record<string, unknown>) => {
    const out: Record<string, unknown> = {};
    for (const k in obj) {
      if (obj[k] !== undefined) out[k] = obj[k];
    }
    return out;
  },
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    contact: {
      findFirst: (...args: unknown[]) => mockContactFindFirst(...args),
      update: (...args: unknown[]) => mockContactUpdate(...args),
      delete: (...args: unknown[]) => mockContactDelete(...args),
    },
  },
}));

beforeEach(() => {
  mockRequireUserAndOrg.mockReset();
  mockContactFindFirst.mockReset();
  mockContactUpdate.mockReset();
  mockContactDelete.mockReset();
});

describe('PATCH /api/syncrolum/contacts/[id]', () => {
  it('updates aiPausedAt to null when resuming AI closer', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_1',
      organizationId: 'org_1',
    });

    mockContactFindFirst.mockResolvedValueOnce({
      id: 'contact_1',
      organizationId: 'org_1',
    });

    mockContactUpdate.mockResolvedValueOnce({
      id: 'contact_1',
      firstName: 'Awa',
      aiPausedAt: null,
    });

    const { PATCH } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/contacts/contact_1', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        aiPausedAt: null,
      }),
    });

    const res = await PATCH(req, { params: Promise.resolve({ id: 'contact_1' }) });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.contact.aiPausedAt).toBeNull();
    expect(mockContactUpdate).toHaveBeenCalledWith({
      where: { id: 'contact_1' },
      data: { aiPausedAt: null },
    });
  });

  it('updates aiPausedAt to ISO string when manually pausing AI closer', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_1',
      organizationId: 'org_1',
    });

    mockContactFindFirst.mockResolvedValueOnce({
      id: 'contact_1',
      organizationId: 'org_1',
    });

    const pauseDate = new Date('2026-11-17T08:00:00.000Z');
    mockContactUpdate.mockResolvedValueOnce({
      id: 'contact_1',
      firstName: 'Awa',
      aiPausedAt: pauseDate,
    });

    const { PATCH } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/contacts/contact_1', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        aiPausedAt: pauseDate.toISOString(),
      }),
    });

    const res = await PATCH(req, { params: Promise.resolve({ id: 'contact_1' }) });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(mockContactUpdate).toHaveBeenCalledWith({
      where: { id: 'contact_1' },
      data: { aiPausedAt: pauseDate },
    });
  });
});
