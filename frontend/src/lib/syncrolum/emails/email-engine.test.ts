import { describe, it, expect, vi, beforeEach } from 'vitest';
import { encryptSmtpPassword, decryptSmtpPassword } from './crypto';
import { injectEmailTracking, sendEmail } from './email-engine';
import { getExpectedDnsRecords } from './dns-verifier';

// Mocks
const mockSmtpFindUnique = vi.fn();
const mockEmailLogCreate = vi.fn();
const mockEmailLogUpdate = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    emailSmtpConfig: {
      findUnique: (...args: unknown[]) => mockSmtpFindUnique(...args),
    },
    emailLog: {
      create: (...args: unknown[]) => mockEmailLogCreate(...args),
      update: (...args: unknown[]) => mockEmailLogUpdate(...args),
    },
  },
}));

const mockSendMail = vi.fn();
vi.mock('nodemailer', () => ({
  default: {
    createTransport: vi.fn(() => ({
      sendMail: (...args: unknown[]) => mockSendMail(...args),
      verify: vi.fn().mockResolvedValue(true),
    })),
  },
}));

describe('Resend-Style Email Engine', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('AES-256-GCM Password Encryption', () => {
    it('encrypts and decrypts SMTP passwords symmetrically', () => {
      const password = 'SuperSecretSmtpPass!123';
      const encrypted = encryptSmtpPassword(password);

      expect(encrypted).not.toBe(password);
      expect(encrypted.split(':')).toHaveLength(3);

      const decrypted = decryptSmtpPassword(encrypted);
      expect(decrypted).toBe(password);
    });
  });

  describe('injectEmailTracking', () => {
    it('injects invisible 1x1 pixel into HTML body', () => {
      const html =
        '<html><body><h1>Bienvenue</h1><p>Merci pour votre inscription</p></body></html>';
      const tracked = injectEmailTracking(html, 'log_123', true, false);

      expect(tracked).toContain('/api/public/email-track/open/log_123');
      expect(tracked).toContain('width="1" height="1"');
    });

    it('rewrites external links for click tracking', () => {
      const html =
        '<p>Cliquez ici: <a href="https://syncrolum.com/dashboard">Mon Dashboard</a></p>';
      const tracked = injectEmailTracking(html, 'log_123', false, true);

      expect(tracked).toContain(
        '/api/public/email-track/click/log_123?url=https%3A%2F%2Fsyncrolum.com%2Fdashboard',
      );
    });
  });

  describe('getExpectedDnsRecords', () => {
    it('generates SPF, DKIM and DMARC records for custom domain', () => {
      const records = getExpectedDnsRecords('mail.leader-elite.com', 'syncrolum');
      expect(records).toHaveLength(3);

      const spf = records.find((r) => r.purpose === 'SPF');
      expect(spf?.value).toContain('v=spf1');

      const dkim = records.find((r) => r.purpose === 'DKIM');
      expect(dkim?.name).toBe('syncrolum._domainkey.mail.leader-elite.com');

      const dmarc = records.find((r) => r.purpose === 'DMARC');
      expect(dmarc?.name).toBe('_dmarc.mail.leader-elite.com');
    });
  });

  describe('sendEmail', () => {
    it('creates EmailLog and dispatches email via configured SMTP', async () => {
      mockSmtpFindUnique.mockResolvedValueOnce({
        id: 'smtp_1',
        organizationId: 'org_test',
        providerLabel: 'SES',
        host: 'email-smtp.eu-central-1.amazonaws.com',
        port: 587,
        secure: false,
        username: 'AKIAIOSFODNN7EXAMPLE',
        encryptedPass: encryptSmtpPassword('sesPassword123'),
        fromName: 'Syncrolum Pro',
        fromEmail: 'contact@syncrolum.com',
      });

      mockEmailLogCreate.mockResolvedValueOnce({
        id: 'log_456',
        createdAt: new Date('2026-11-20T00:00:00Z'),
      });

      mockSendMail.mockResolvedValueOnce({ messageId: 'msg_ses_789' });

      const result = await sendEmail({
        organizationId: 'org_test',
        to: 'client@example.com',
        subject: 'Votre facture mensuelle',
        html: '<p>Voici votre facture</p>',
      });

      expect(result.status).toBe('SENT');
      expect(result.providerMessageId).toBe('msg_ses_789');
      expect(mockEmailLogUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'log_456' },
          data: expect.objectContaining({
            status: 'SENT',
            providerMessageId: 'msg_ses_789',
          }),
        }),
      );
    });
  });
});
