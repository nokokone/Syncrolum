import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockSendSmsForOrg = vi.fn();
const mockContactFindMany = vi.fn();
const mockContactFindFirst = vi.fn();
const mockSmsFindMany = vi.fn();
const mockEmailFindMany = vi.fn();
const mockEmailCreate = vi.fn();
const mockEnqueueOutbox = vi.fn();

vi.mock('../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) =>
    NextResponse.json({ error: code, message: message ?? code }, { status }),
}));

vi.mock('@/lib/syncrolum/sms/dispatcher', () => ({
  sendSmsForOrg: (...args: unknown[]) => mockSendSmsForOrg(...args),
}));

vi.mock('@/lib/server/outbox', () => ({
  enqueueOutbox: (...args: unknown[]) => mockEnqueueOutbox(...args),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    contact: {
      findMany: (...args: unknown[]) => mockContactFindMany(...args),
      findFirst: (...args: unknown[]) => mockContactFindFirst(...args),
    },
    smsMessageLog: {
      findMany: (...args: unknown[]) => mockSmsFindMany(...args),
    },
    emailJob: {
      findMany: (...args: unknown[]) => mockEmailFindMany(...args),
      create: (...args: unknown[]) => mockEmailCreate(...args),
    },
    $transaction: (fn: (tx: unknown) => Promise<unknown>) => fn({}),
  },
}));

beforeEach(() => {
  mockRequireUserAndOrg.mockReset();
  mockSendSmsForOrg.mockReset();
  mockContactFindMany.mockReset();
  mockContactFindFirst.mockReset();
  mockSmsFindMany.mockReset();
  mockEmailFindMany.mockReset();
  mockEmailCreate.mockReset();
  mockEnqueueOutbox.mockReset();
});

describe('GET /api/syncrolum/conversations', () => {
  it('returns correlated conversations for the organization', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_1',
      organizationId: 'org_1',
    });

    const now = new Date();
    mockContactFindMany.mockResolvedValueOnce([
      {
        id: 'contact_1',
        firstName: 'Moussa',
        lastName: 'Diop',
        email: 'moussa@example.com',
        phone: '+221771234567',
        company: 'Diop Tech',
        stage: 'LEAD',
        tags: ['VIP'],
        notes: 'Client potentiel',
        createdAt: now,
        submissions: [
          {
            id: 'sub_1',
            form: { name: 'Devis', slug: 'devis' },
            payload: { message: 'Besoin d un devis' },
            createdAt: now,
          },
        ],
        appointments: [],
        deals: [],
        tasks: [],
      },
    ]);

    mockSmsFindMany.mockResolvedValueOnce([
      {
        id: 'sms_1',
        toNumber: '+221771234567',
        fromNumber: '+12025550199',
        body: 'Bonjour Moussa, devis envoyé.',
        status: 'SENT',
        createdAt: now,
      },
    ]);

    mockEmailFindMany.mockResolvedValueOnce([]);

    const { GET } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/conversations');
    const res = await GET(req);

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.conversations).toHaveLength(1);
    expect(json.conversations[0].contact.firstName).toBe('Moussa');
    expect(json.conversations[0].contact.aiPausedAt).toBeNull();
    expect(json.conversations[0].messages).toHaveLength(2); // 1 form sub + 1 SMS

    // Vérification P0 (T-02) : Étanchéité multi-tenant de l'inbox sur les emails
    expect(mockEmailFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId: 'org_1' },
      }),
    );
  });

  it('exposes aiPausedAt ISO timestamp when contact is paused for human handover', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_1',
      organizationId: 'org_1',
    });

    const now = new Date('2026-11-17T06:00:00.000Z');
    mockContactFindMany.mockResolvedValueOnce([
      {
        id: 'contact_paused',
        firstName: 'Fatou',
        lastName: 'Traore',
        email: 'fatou@example.com',
        phone: '+2250102030405',
        company: 'Traore SARL',
        stage: 'PROSPECT',
        tags: ['HANDOVER'],
        notes: null,
        aiPausedAt: now,
        createdAt: now,
        submissions: [],
        appointments: [],
        deals: [],
        tasks: [],
      },
    ]);

    mockSmsFindMany.mockResolvedValueOnce([]);
    mockEmailFindMany.mockResolvedValueOnce([]);

    const { GET } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/conversations');
    const res = await GET(req);

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.conversations[0].contact.aiPausedAt).toBe('2026-11-17T06:00:00.000Z');
  });
});

describe('POST /api/syncrolum/conversations', () => {
  it('sends an SMS message to contact', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_1',
      organizationId: 'org_1',
    });

    mockContactFindFirst.mockResolvedValueOnce({
      id: 'contact_1',
      phone: '+221771234567',
      organizationId: 'org_1',
    });

    mockSendSmsForOrg.mockResolvedValueOnce({
      ok: true,
      logId: 'sms_log_1',
      attempts: 1,
    });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/conversations', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contactId: 'contact_1',
        channel: 'SMS',
        body: 'Votre rendez-vous est confirmé pour demain.',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.channel).toBe('SMS');
    expect(mockSendSmsForOrg).toHaveBeenCalledWith({
      organizationId: 'org_1',
      to: '+221771234567',
      body: 'Votre rendez-vous est confirmé pour demain.',
    });
  });

  it('schedules an Email message to contact', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_1',
      organizationId: 'org_1',
    });

    mockContactFindFirst.mockResolvedValueOnce({
      id: 'contact_1',
      email: 'moussa@example.com',
      organizationId: 'org_1',
    });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/conversations', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contactId: 'contact_1',
        channel: 'EMAIL',
        subject: 'Votre devis Syncrolum',
        body: 'Voici le récapitulatif de votre devis.',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.channel).toBe('EMAIL');
    expect(mockEmailCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          organizationId: 'org_1',
          to: 'moussa@example.com',
          subject: 'Votre devis Syncrolum',
        }),
      }),
    );
  });
});

