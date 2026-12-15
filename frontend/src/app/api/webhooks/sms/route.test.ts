import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { createHmac } from 'node:crypto';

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
      findMany: (...args: unknown[]) => mockFindMany('smsProviderConfig', ...args),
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
      findMany: (...args: unknown[]) => mockFindMany('smsMessageLog', ...args),
      create: (...args: unknown[]) => mockCreate('smsMessageLog', ...args),
    },
  },
}));

beforeEach(() => {
  mockFindUnique.mockReset();
  mockFindFirst.mockReset();
  mockFindMany.mockReset();
  mockFindMany.mockResolvedValue([]);
  mockCreate.mockReset();
  mockUpdate.mockReset();
  mockProcessInboundMessage.mockReset();
  mockProcessInboundMessage.mockResolvedValue({ processed: true });
  mockWaitUntil.mockReset();
  // Fix E-05 : le webhook SMS est désormais fail-closed en production
  // (refuse 401 si SMS_WEBHOOK_SECRET n'est pas fourni). En test on garde
  // le mode permissif explicite pour ne vérifier que la logique applicative,
  // sauf dans le describe « HMAC signature verification » qui pose le secret.
  process.env.SMS_WEBHOOK_PERMISSIVE = '1';
});

afterEach(() => {
  delete process.env.SMS_WEBHOOK_PERMISSIVE;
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
    mockFindMany.mockImplementation((model: string) =>
      Promise.resolve(
        model === 'smsProviderConfig' ? [{ id: 'cfg_1', organizationId: 'org_1' }] : [],
      ),
    );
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

  describe('Isolation multi-tenant du routage entrant', () => {
    function inbound() {
      return new NextRequest('http://localhost/api/webhooks/sms', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          From: '+2250102030405',
          To: '+2250700000000',
          Body: 'Bonjour',
        }),
      });
    }

    it('rejette un numéro configuré par deux organisations (422 AMBIGUOUS_TENANT_SMS)', async () => {
      mockFindFirst.mockResolvedValue(null);
      mockFindMany.mockImplementation((model: string) =>
        Promise.resolve(
          model === 'smsProviderConfig'
            ? [
                { id: 'cfg_a', organizationId: 'org_a' },
                { id: 'cfg_b', organizationId: 'org_b' },
              ]
            : [],
        ),
      );
      const { POST } = await import('./route');
      const res = await POST(inbound());
      expect(res.status).toBe(422);
      expect((await res.json()).error).toBe('AMBIGUOUS_TENANT_SMS');
      expect(mockCreate).not.toHaveBeenCalled();
      expect(mockProcessInboundMessage).not.toHaveBeenCalled();
    });

    it('le repli par SMS sortant filtre sur le numéro d’envoi et refuse plusieurs organisations', async () => {
      mockFindFirst.mockResolvedValue(null);
      mockFindMany.mockImplementation((model: string) =>
        Promise.resolve(
          model === 'smsMessageLog'
            ? [{ organizationId: 'org_a' }, { organizationId: 'org_b' }]
            : [],
        ),
      );
      const { POST } = await import('./route');
      const res = await POST(inbound());
      expect(res.status).toBe(422);
      expect((await res.json()).error).toBe('AMBIGUOUS_TENANT_SMS');
      const logCall = mockFindMany.mock.calls.find((c) => c[0] === 'smsMessageLog');
      expect(logCall?.[1]).toMatchObject({
        where: { toNumber: '+2250102030405', fromNumber: '+2250700000000' },
      });
      expect(mockCreate).not.toHaveBeenCalled();
    });
  });

  describe('Fail-closed in production (fix E-05)', () => {
    const ORIGINAL_ENV = process.env.NODE_ENV;

    beforeEach(() => {
      // Simule un déploiement production sans SMS_WEBHOOK_SECRET configuré.
      // Le webhook doit refuser toute requête, sans rattacher de contact
      // ni déclencher l'IA.
      delete process.env.SMS_WEBHOOK_SECRET;
      delete process.env.SMS_WEBHOOK_PERMISSIVE;
      vi.stubEnv('NODE_ENV', 'production');
    });

    afterEach(() => {
      if (ORIGINAL_ENV === undefined) {
        vi.unstubAllEnvs();
      } else {
        vi.stubEnv('NODE_ENV', ORIGINAL_ENV);
      }
    });

    it('rejects every inbound SMS with 401 WEBHOOK_SECRET_NOT_CONFIGURED when SMS_WEBHOOK_SECRET is missing in production', async () => {
      const { POST } = await import('./route');
      const req = new NextRequest('http://localhost/api/webhooks/sms', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          From: '+221771234567',
          To: '+12025550199',
          Body: 'Abuse attempt without secret',
        }),
      });
      const res = await POST(req);
      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.error).toBe('WEBHOOK_SECRET_NOT_CONFIGURED');
      expect(mockFindFirst).not.toHaveBeenCalled();
      expect(mockCreate).not.toHaveBeenCalled();
      expect(mockWaitUntil).not.toHaveBeenCalled();
    });
  });

  describe('HMAC signature verification (strict mode)', () => {
    const SECRET = 'test-webhook-secret-strict';

    beforeEach(() => {
      process.env.SMS_WEBHOOK_SECRET = SECRET;
    });

    afterEach(() => {
      delete process.env.SMS_WEBHOOK_SECRET;
    });

    it('rejects a request without x-webhook-signature when SMS_WEBHOOK_SECRET is set', async () => {
      const { POST } = await import('./route');
      const payload = JSON.stringify({
        From: '+221771234567',
        To: '+12025550199',
        Body: 'Attempted bypass',
      });
      const req = new NextRequest('http://localhost/api/webhooks/sms', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: payload,
      });
      const res = await POST(req);
      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.error).toBe('MISSING_SIGNATURE');
      expect(mockFindFirst).not.toHaveBeenCalled();
      expect(mockCreate).not.toHaveBeenCalled();
    });

    it('rejects a request with an invalid signature', async () => {
      const { POST } = await import('./route');
      const payload = JSON.stringify({
        From: '+221771234567',
        To: '+12025550199',
        Body: 'Tampered',
      });
      const req = new NextRequest('http://localhost/api/webhooks/sms', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-webhook-signature': 'sha256=' + 'a'.repeat(64),
        },
        body: payload,
      });
      const res = await POST(req);
      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.error).toBe('INVALID_SIGNATURE');
      expect(mockCreate).not.toHaveBeenCalled();
    });

    it('accepts a request with a valid HMAC-SHA256 signature', async () => {
      mockFindMany.mockImplementation((model: string) =>
        Promise.resolve(
          model === 'smsProviderConfig' ? [{ id: 'cfg_1', organizationId: 'org_1' }] : [],
        ),
      );
      mockFindFirst.mockImplementation((model: string) => {
        if (model === 'smsProviderConfig') {
          return Promise.resolve({ id: 'cfg_1', organizationId: 'org_1' });
        }
        if (model === 'contact') {
          return Promise.resolve(null);
        }
        return Promise.resolve(null);
      });

      mockCreate.mockImplementation((model: string, args: { data: Record<string, unknown> }) => {
        if (model === 'contact') return Promise.resolve({ id: 'contact_new', ...args.data });
        if (model === 'smsMessageLog') return Promise.resolve({ id: 'log_new', ...args.data });
        return Promise.resolve({ id: 'id_1' });
      });

      const { POST } = await import('./route');
      const payload = JSON.stringify({
        From: '+221771234567',
        To: '+12025550199',
        Body: 'Authenticated inbound',
        MessageSid: 'SM_valid',
      });
      const sig = createHmac('sha256', SECRET).update(payload).digest('hex');
      const req = new NextRequest('http://localhost/api/webhooks/sms', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-webhook-signature': `sha256=${sig}`,
        },
        body: payload,
      });
      const res = await POST(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
    });
  });
});
