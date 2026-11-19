import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mockFindUnique = vi.fn();
const mockFindFirst = vi.fn();
const mockFindMany = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();

const mockProcessInboundMessage = vi.fn().mockResolvedValue({ processed: true });
const mockWaitUntil = vi.fn();

vi.mock('@vercel/functions', () => ({
  waitUntil: (promise: Promise<unknown>) => mockWaitUntil(promise),
}));

vi.mock('@/lib/syncrolum/ai/agent-service', () => ({
  ConversationalAIAgent: {
    processInboundMessage: (...args: unknown[]) => mockProcessInboundMessage(...args),
  },
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    smsProviderConfig: {
      findFirst: (...args: unknown[]) => mockFindFirst('smsProviderConfig', ...args),
    },
    organization: {
      findFirst: (...args: unknown[]) => mockFindFirst('organization', ...args),
      findUnique: (...args: unknown[]) => mockFindUnique('organization', ...args),
    },
    contact: {
      findFirst: (...args: unknown[]) => mockFindFirst('contact', ...args),
      create: (...args: unknown[]) => mockCreate('contact', ...args),
    },
    smsMessageLog: {
      findFirst: (...args: unknown[]) => mockFindFirst('smsMessageLog', ...args),
      create: (...args: unknown[]) => mockCreate('smsMessageLog', ...args),
    },
  },
}));

beforeEach(() => {
  mockFindUnique.mockReset();
  mockFindFirst.mockReset();
  mockFindMany.mockReset();
  mockCreate.mockReset();
  mockUpdate.mockReset();
});

describe('POST /api/webhooks/sms', () => {
  it('rejects payload missing from or body with 400', async () => {
    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/webhooks/sms', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe('MISSING_FROM_OR_BODY');
  });

  it('rejects unresolved orphan SMS with 422 UNRESOLVED_TENANT_ORPHAN_SMS (anti-leak protection)', async () => {
    // Aucune configuration trouvée et aucun SMS sortant préalable
    mockFindFirst.mockResolvedValue(null);

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/webhooks/sms', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        From: '+2250102030405',
        To: '+2259999999999',
        Body: 'Message vers numéro orphelin inconnu',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.error).toBe('UNRESOLVED_TENANT_ORPHAN_SMS');
    expect(mockWaitUntil).not.toHaveBeenCalled();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('receives inbound JSON SMS, resolves org, creates contact, and logs message', async () => {
    // 1. Resolve org via SmsProviderConfig
    mockFindFirst.mockImplementation((model: string) => {
      if (model === 'smsProviderConfig') {
        return Promise.resolve({ id: 'cfg_1', organizationId: 'org_1' });
      }
      if (model === 'contact') {
        return Promise.resolve(null); // Contact does not exist yet
      }
      return Promise.resolve(null);
    });

    mockCreate.mockImplementation((model: string, args: { data: Record<string, unknown> }) => {
      if (model === 'contact') {
        return Promise.resolve({ id: 'contact_new', ...args.data });
      }
      if (model === 'smsMessageLog') {
        return Promise.resolve({ id: 'log_new', ...args.data });
      }
      return Promise.resolve({ id: 'id_1' });
    });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/webhooks/sms', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        From: '+221771234567',
        To: '+12025550199',
        Body: 'Bonjour, je souhaite un devis pour votre offre.',
        MessageSid: 'SM123456',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.contactId).toBe('contact_new');
    expect(json.logId).toBe('log_new');

    expect(mockProcessInboundMessage).toHaveBeenCalledWith(
      'contact_new',
      'org_1',
      'Bonjour, je souhaite un devis pour votre offre.',
      'SMS',
    );
    expect(mockWaitUntil).toHaveBeenCalledTimes(1);
  });
});
