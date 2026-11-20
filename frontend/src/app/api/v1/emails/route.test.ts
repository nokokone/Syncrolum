import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockOrgFindFirst = vi.fn();
const mockEmailApiKeyFindFirst = vi.fn();
const mockEmailApiKeyUpdate = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    emailApiKey: {
      findFirst: (...args: unknown[]) => mockEmailApiKeyFindFirst(...args),
      update: (...args: unknown[]) => mockEmailApiKeyUpdate(...args),
    },
    organization: {
      findFirst: (...args: unknown[]) => mockOrgFindFirst(...args),
    },
  },
}));

const mockSendEmail = vi.fn();
vi.mock('@/lib/syncrolum/email/email-engine', () => ({
  sendTransactionalEmail: (...args: unknown[]) => mockSendEmail(...args),
}));

describe('Resend-Compatible REST API (POST /api/v1/emails)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('authenticates with Bearer sk_sync_... and dispatches email returning Resend-format JSON', async () => {
    mockEmailApiKeyFindFirst.mockResolvedValueOnce({
      id: 'key_1',
      organizationId: 'org_abidjan_mlm',
    });
    mockSendEmail.mockResolvedValueOnce({
      id: 'em_resend_123',
      from: 'Acme <onboarding@resend.dev>',
      to: ['lead@client.ci'],
      status: 'SENT',
      createdAt: '2026-11-20T00:00:00.000Z',
    });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/v1/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer sk_sync_org_abidjan_mlm',
      },
      body: JSON.stringify({
        from: 'Acme <onboarding@resend.dev>',
        to: 'lead@client.ci',
        subject: 'Bienvenue sur la plateforme !',
        html: '<p>Félicitations pour votre accès.</p>',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.id).toBe('em_resend_123');
    expect(data.from).toBe('Acme <onboarding@resend.dev>');
    expect(data.to).toEqual(['lead@client.ci']);
    expect(data.createdAt).toBe('2026-11-20T00:00:00.000Z');

    expect(mockSendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        organizationId: 'org_abidjan_mlm',
        subject: 'Bienvenue sur la plateforme !',
      }),
    );
  });

  it('returns 422 validation_error if required fields are missing', async () => {
    mockEmailApiKeyFindFirst.mockResolvedValueOnce({
      id: 'key_1',
      organizationId: 'org_abidjan_mlm',
    });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/v1/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer sk_sync_org_abidjan_mlm',
      },
      body: JSON.stringify({
        // missing from, to, subject
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(422);
    const data = await res.json();
    expect(data.name).toBe('validation_error');
  });
});
