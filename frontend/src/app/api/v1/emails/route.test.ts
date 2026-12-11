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

  it("refuse un jeton « sk_sync_<id d'organisation> » sans clé enregistrée (plus de repli)", async () => {
    mockEmailApiKeyFindFirst.mockResolvedValueOnce(null);
    mockOrgFindFirst.mockResolvedValueOnce({ id: 'org_victime' });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/v1/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer sk_sync_org_victime',
      },
      body: JSON.stringify({
        from: 'Usurpation <no-reply@exemple.test>',
        to: 'cible@exemple.test',
        subject: 'Test',
        html: '<p>x</p>',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    expect(mockOrgFindFirst).not.toHaveBeenCalled();
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it('ignore le champ `path` des pièces jointes (pas de lecture de fichier serveur)', async () => {
    mockEmailApiKeyFindFirst.mockResolvedValueOnce({ id: 'key_1', organizationId: 'org_a' });
    mockSendEmail.mockResolvedValueOnce({
      id: 'em_1',
      from: 'A <a@exemple.test>',
      to: ['b@exemple.test'],
      status: 'SENT',
      createdAt: '2026-12-11T00:00:00.000Z',
    });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/v1/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer sk_sync_live_valide' },
      body: JSON.stringify({
        from: 'A <a@exemple.test>',
        to: 'b@exemple.test',
        subject: 'Pièce jointe',
        html: '<p>x</p>',
        attachments: [{ filename: 'secret.txt', path: '/etc/passwd' }],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const sent = mockSendEmail.mock.calls[0]?.[0] as {
      attachments: Array<Record<string, unknown>>;
    };
    expect(sent.attachments[0]).toEqual({ filename: 'secret.txt' });
    expect(sent.attachments[0]).not.toHaveProperty('path');
  });
});
