import { describe, it, expect, vi, beforeEach } from 'vitest';
import { smartSendEmailWithFailover } from './smart-failover-router';

const mockSuppressionFindUnique = vi.fn();
const mockSmtpFindMany = vi.fn();
const mockEmailLogCreate = vi.fn();
const mockEmailLogUpdate = vi.fn();
const mockEmailLogCount = vi.fn();
const mockWebhookFindMany = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    emailSuppression: {
      findUnique: (...args: unknown[]) => mockSuppressionFindUnique(...args),
    },
    emailSmtpConfig: {
      findMany: (...args: unknown[]) => mockSmtpFindMany(...args),
    },
    emailDomain: {
      findFirst: vi.fn().mockResolvedValue({
        id: 'dom-1',
        domain: 'syncrolum.com',
        warmupStage: 15,
        warmupEnabled: false,
      }),
    },
    emailLog: {
      create: (...args: unknown[]) => mockEmailLogCreate(...args),
      update: (...args: unknown[]) => mockEmailLogUpdate(...args),
      count: (...args: unknown[]) => mockEmailLogCount(...args),
    },
    emailWebhookEndpoint: {
      findMany: (...args: unknown[]) => mockWebhookFindMany(...args),
    },
  },
}));

vi.mock('./smtp-crypto', () => ({
  decryptSmtpSecret: vi.fn(() => 'test-clear-password'),
}));

vi.mock('./anti-ssrf', () => ({
  assertSafeSmtpHost: vi.fn().mockResolvedValue(true),
}));

const mockSendMail = vi.fn();
vi.mock('nodemailer', () => ({
  default: {
    createTransport: vi.fn(() => ({
      sendMail: (...args: unknown[]) => mockSendMail(...args),
    })),
  },
}));

describe('Smart Failover Router (Zero Loss)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects sending and marks log as SUPPRESSED if recipient is in suppression list', async () => {
    mockSuppressionFindUnique.mockResolvedValue({
      id: 'supp-1',
      email: 'spam-trap@example.com',
      reason: 'HARD_BOUNCE',
    });

    mockEmailLogCreate.mockResolvedValue({
      id: 'log-supp-1',
      createdAt: new Date(),
    });

    const result = await smartSendEmailWithFailover({
      organizationId: 'org-test',
      to: 'spam-trap@example.com',
      subject: 'Test Subject',
      html: '<p>Test</p>',
    });

    expect(result.status).toBe('SUPPRESSED');
    expect(result.errorMessage).toContain('Destinataire exclu');
    expect(mockSendMail).not.toHaveBeenCalled();
  });

  it('automatically falls back to Relay 2 if Relay 1 fails', async () => {
    mockSuppressionFindUnique.mockResolvedValue(null);

    mockEmailLogCreate.mockResolvedValue({
      id: 'log-failover-1',
      createdAt: new Date(),
    });

    mockSmtpFindMany.mockResolvedValue([
      {
        id: 'relay-1',
        host: 'smtp.primary-fails.com',
        port: 587,
        secure: false,
        username: 'user1',
        encryptedPass: 'enc1',
        fromName: 'Syncrolum Primary',
        fromEmail: 'noreply@syncrolum.com',
        priority: 1,
      },
      {
        id: 'relay-2',
        host: 'smtp.secondary-success.com',
        port: 587,
        secure: false,
        username: 'user2',
        encryptedPass: 'enc2',
        fromName: 'Syncrolum Backup',
        fromEmail: 'backup@syncrolum.com',
        priority: 2,
      },
    ]);

    // First attempt fails, second succeeds
    mockSendMail
      .mockRejectedValueOnce(new Error('Relay 1 connection timeout'))
      .mockResolvedValueOnce({ messageId: 'msg-success-from-relay-2' });

    mockEmailLogUpdate.mockResolvedValue({});
    mockWebhookFindMany.mockResolvedValue([]);

    const result = await smartSendEmailWithFailover({
      organizationId: 'org-test',
      to: 'client@example.com',
      subject: 'Test Failover Order',
      html: '<p>Bienvenue</p>',
    });

    expect(result.status).toBe('SENT');
    expect(result.providerMessageId).toBe('msg-success-from-relay-2');
    expect(mockSendMail).toHaveBeenCalledTimes(2);
  });
});
