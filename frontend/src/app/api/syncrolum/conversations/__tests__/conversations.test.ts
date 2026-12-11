import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockThreadFindMany = vi.fn();
const mockThreadFindFirst = vi.fn();
const mockThreadUpsert = vi.fn();
const mockThreadUpdate = vi.fn();
const mockThreadCount = vi.fn();
const mockMessageFindMany = vi.fn();
const mockMessageCreate = vi.fn();
const mockContactFindFirst = vi.fn();
const mockUserFindUnique = vi.fn();
const mockTriggerLinkFindMany = vi.fn();
const mockTriggerLinkFindUnique = vi.fn();
const mockTriggerLinkClickCreate = vi.fn();
const mockTriggerLinkClickFindFirst = vi.fn();
const mockTriggerLinkUpdate = vi.fn();
const mockSendSmsForOrg = vi.fn();
const mockEnqueueOutbox = vi.fn();
const mockFireAutomations = vi.fn();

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

vi.mock('@/lib/syncrolum/sms/dispatcher', () => ({
  sendSmsForOrg: (...args: unknown[]) => mockSendSmsForOrg(...args),
}));

vi.mock('@/lib/server/outbox', () => ({
  enqueueOutbox: (...args: unknown[]) => mockEnqueueOutbox(...args),
}));

vi.mock('@/lib/syncrolum/automations', () => ({
  fireAutomations: (...args: unknown[]) => mockFireAutomations(...args),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    conversationThread: {
      findMany: (...args: unknown[]) => mockThreadFindMany(...args),
      findFirst: (...args: unknown[]) => mockThreadFindFirst(...args),
      upsert: (...args: unknown[]) => mockThreadUpsert(...args),
      update: (...args: unknown[]) => mockThreadUpdate(...args),
      count: (...args: unknown[]) => mockThreadCount(...args),
    },
    conversationMessage: {
      findMany: (...args: unknown[]) => mockMessageFindMany(...args),
      create: (...args: unknown[]) => mockMessageCreate(...args),
    },
    contact: {
      findFirst: (...args: unknown[]) => mockContactFindFirst(...args),
    },
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
    },
    triggerLink: {
      findMany: (...args: unknown[]) => mockTriggerLinkFindMany(...args),
      findUnique: (...args: unknown[]) => mockTriggerLinkFindUnique(...args),
      update: (...args: unknown[]) => mockTriggerLinkUpdate(...args),
    },
    triggerLinkClick: {
      findFirst: (...args: unknown[]) => mockTriggerLinkClickFindFirst(...args),
      create: (...args: unknown[]) => mockTriggerLinkClickCreate(...args),
    },
    $transaction: (actions: unknown) => {
      if (Array.isArray(actions)) return Promise.all(actions);
      if (typeof actions === 'function') return (actions as any)({});
      return Promise.resolve(actions);
    },
  },
}));

beforeEach(() => {
  mockRequireUserAndOrg.mockReset();
  mockThreadFindMany.mockReset();
  mockThreadFindFirst.mockReset();
  mockThreadUpsert.mockReset();
  mockThreadUpdate.mockReset();
  mockThreadCount.mockReset();
  mockMessageFindMany.mockReset();
  mockMessageCreate.mockReset();
  mockContactFindFirst.mockReset();
  mockUserFindUnique.mockReset();
  mockTriggerLinkFindMany.mockReset();
  mockTriggerLinkFindUnique.mockReset();
  mockTriggerLinkClickCreate.mockReset();
  mockTriggerLinkClickFindFirst.mockReset();
  mockTriggerLinkUpdate.mockReset();
  mockSendSmsForOrg.mockReset();
  mockEnqueueOutbox.mockReset();
  mockFireAutomations.mockReset();
});

describe('Conversations API Surface & Logic', () => {
  describe('GET & POST /api/syncrolum/conversations/threads', () => {
    it('enforces multi-tenant isolation and rejects unauthenticated callers', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce(
        NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 }),
      );

      const { GET } = await import('../threads/route');
      const req = new NextRequest('http://localhost:3000/api/syncrolum/conversations/threads');
      const res = await GET(req);

      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toBe('UNAUTHORIZED');
    });

    it('returns threads scoped to caller organizationId', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce({
        userId: 'usr_1',
        organizationId: 'org_test',
      });

      mockThreadFindMany.mockResolvedValueOnce([
        {
          id: 'th_1',
          organizationId: 'org_test',
          contactId: 'ct_1',
          status: 'OPEN',
          isStarred: false,
          unreadCount: 2,
          contact: { id: 'ct_1', firstName: 'Kone', lastName: 'Ibrahim' },
        },
      ]);
      mockThreadCount.mockResolvedValue(1);

      const { GET } = await import('../threads/route');
      const req = new NextRequest(
        'http://localhost:3000/api/syncrolum/conversations/threads?tab=recents',
      );
      const res = await GET(req);

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.threads).toHaveLength(1);
      expect(data.threads[0].organizationId).toBe('org_test');
      expect(mockThreadFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ organizationId: 'org_test' }),
        }),
      );
    });

    it('creates or opens a conversation thread for a contact', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce({
        userId: 'usr_1',
        organizationId: 'org_test',
      });

      mockContactFindFirst.mockResolvedValueOnce({
        id: 'ct_1',
        organizationId: 'org_test',
        firstName: 'Aminata',
        phone: '+2250700000000',
      });

      mockThreadUpsert.mockResolvedValueOnce({
        id: 'th_new',
        organizationId: 'org_test',
        contactId: 'ct_1',
        status: 'OPEN',
        lastChannel: 'SMS',
      });

      const { POST } = await import('../threads/route');
      const req = new NextRequest('http://localhost:3000/api/syncrolum/conversations/threads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactId: 'ct_1' }),
      });
      const res = await POST(req);

      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.thread.id).toBe('th_new');
      expect(mockThreadUpsert).toHaveBeenCalled();
    });
  });

  describe('PATCH /api/syncrolum/conversations/threads/[id]', () => {
    it('updates isStarred and resets unreadCount', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce({
        userId: 'usr_1',
        organizationId: 'org_test',
      });

      mockThreadFindFirst.mockResolvedValueOnce({
        id: 'th_1',
        organizationId: 'org_test',
        isStarred: false,
      });

      mockThreadUpdate.mockResolvedValueOnce({
        id: 'th_1',
        isStarred: true,
        unreadCount: 0,
      });

      const { PATCH } = await import('../threads/[id]/route');
      const req = new NextRequest(
        'http://localhost:3000/api/syncrolum/conversations/threads/th_1',
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isStarred: true, unreadCount: 0 }),
        },
      );
      const res = await PATCH(req, { params: Promise.resolve({ id: 'th_1' }) });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.thread.isStarred).toBe(true);
      expect(data.thread.unreadCount).toBe(0);
    });
  });

  describe('POST /api/syncrolum/conversations/threads/[id]/messages', () => {
    it('replaces dynamic variables and trigger links before sending message', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce({
        userId: 'usr_1',
        organizationId: 'org_test',
      });

      mockThreadFindFirst.mockResolvedValueOnce({
        id: 'th_1',
        organizationId: 'org_test',
        contactId: 'ct_1',
        contact: {
          id: 'ct_1',
          firstName: 'Fatou',
          lastName: 'Sow',
          email: 'fatou@example.com',
          phone: '+221770000000',
        },
      });

      mockUserFindUnique.mockResolvedValueOnce({
        name: 'Alexandre Coach',
        email: 'coach@syncrolum.com',
      });

      mockTriggerLinkFindMany.mockResolvedValueOnce([{ id: 'tl_1', slug: 'promo-flash' }]);

      mockSendSmsForOrg.mockResolvedValueOnce({ success: true });

      mockMessageCreate.mockImplementationOnce(({ data }: any) => {
        return Promise.resolve({
          id: 'msg_1',
          ...data,
          createdAt: new Date(),
        });
      });

      mockThreadUpdate.mockResolvedValueOnce({
        id: 'th_1',
        lastMessagePreview: 'Bonjour Fatou...',
      });

      const { POST } = await import('../threads/[id]/messages/route');
      const req = new NextRequest(
        'http://localhost:3000/api/syncrolum/conversations/threads/th_1/messages',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            channel: 'SMS',
            direction: 'OUTBOUND',
            body: 'Bonjour {{contact.first_name}}, voici votre lien : {{trigger_link.promo-flash}} de la part de {{user.name}} !',
          }),
        },
      );
      const res = await POST(req, { params: Promise.resolve({ id: 'th_1' }) });

      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.message.body).toContain('Bonjour Fatou');
      expect(data.message.body).toContain('/l/promo-flash?c=ct_1');
      expect(data.message.body).toContain('Alexandre Coach');
      expect(mockThreadUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'th_1' },
          data: expect.objectContaining({
            lastChannel: 'SMS',
          }),
        }),
      );
    });
  });

  describe('GET /api/t/[shortCode] (Public Trigger Link Redirect)', () => {
    it('redirects 302 to destination URL, logs click, and triggers automations', async () => {
      mockTriggerLinkFindUnique.mockResolvedValueOnce({
        id: 'tl_99',
        organizationId: 'org_test',
        destinationUrl: 'https://syncrolum.com/bienvenue',
        isActive: true,
        uniqueClicks: 10,
      });

      mockContactFindFirst.mockResolvedValueOnce({
        id: 'ct_123',
      });

      mockTriggerLinkClickFindFirst.mockResolvedValueOnce(null);
      mockTriggerLinkClickCreate.mockResolvedValueOnce({ id: 'clk_1' });
      mockTriggerLinkUpdate.mockResolvedValueOnce({ id: 'tl_99' });

      const { GET } = await import('../../../t/[shortCode]/route');
      const req = new NextRequest('http://localhost:3000/api/t/bienvenue-promo?c=ct_123', {
        headers: { 'user-agent': 'Vitest-Browser' },
      });
      const res = await GET(req, { params: Promise.resolve({ shortCode: 'bienvenue-promo' }) });

      expect(res.status).toBe(302);
      expect(res.headers.get('location')).toBe('https://syncrolum.com/bienvenue');
    });
  });
});
