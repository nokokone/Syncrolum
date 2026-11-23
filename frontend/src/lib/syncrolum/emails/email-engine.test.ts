import { describe, it, expect, vi, beforeEach } from 'vitest';
import { encryptSmtpSecret, decryptSmtpSecret } from '../email/smtp-crypto';
import {
  injectEmailTrackingAndUnsubscribe,
  generateClickSignature,
  verifyClickSignature,
  generateUnsubscribeToken,
  verifyUnsubscribeToken,
} from '../email/email-tracking';
import { getExpectedDnsRecords } from '../email/dns-verifier';
import { sendTransactionalEmail } from '../email/email-engine';

// Mocks
const mockSmtpFindUnique = vi.fn();
const mockSuppressionFindUnique = vi.fn();
const mockEmailLogCreate = vi.fn();
const mockEmailLogUpdate = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    emailSmtpConfig: {
      findUnique: (...args: unknown[]) => mockSmtpFindUnique(...args),
      findFirst: (...args: unknown[]) => mockSmtpFindUnique(...args),
    },
    emailSuppression: {
      findUnique: (...args: unknown[]) => mockSuppressionFindUnique(...args),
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
      const encrypted = encryptSmtpSecret(password);

      expect(encrypted).not.toBe(password);
      expect(encrypted.split(':')).toHaveLength(3);

      const decrypted = decryptSmtpSecret(encrypted);
      expect(decrypted).toBe(password);
    });
  });

  describe('injectEmailTrackingAndUnsubscribe', () => {
    it('injects invisible 1x1 pixel into HTML body', () => {
      const html =
        '<html><body><h1>Bienvenue</h1><p>Merci pour votre inscription</p></body></html>';
      const { html: tracked } = injectEmailTrackingAndUnsubscribe({
        html,
        logId: 'log_123',
        organizationId: 'org_test',
        recipientEmail: 'client@example.com',
        trackOpens: true,
        trackClicks: false,
      });

      expect(tracked).toContain('/api/public/email-track/open/log_123');
      expect(tracked).toContain('width="1" height="1"');
    });

    it('rewrites external links for click tracking with HMAC signature', () => {
      const html =
        '<p>Cliquez ici: <a href="https://syncrolum.com/dashboard">Mon Dashboard</a></p>';
      const { html: tracked } = injectEmailTrackingAndUnsubscribe({
        html,
        logId: 'log_123',
        organizationId: 'org_test',
        recipientEmail: 'client@example.com',
        trackOpens: false,
        trackClicks: true,
      });

      expect(tracked).toContain(
        '/api/public/email-track/click/log_123?u=https%3A%2F%2Fsyncrolum.com%2Fdashboard&sig=',
      );
    });

    it('validates and verifies HMAC signatures for click URLs', () => {
      const logId = 'log_test_sig';
      const targetUrl = 'https://syncrolum.com/pricing';
      const sig = generateClickSignature(logId, targetUrl);

      expect(verifyClickSignature(logId, targetUrl, sig)).toBe(true);
      expect(verifyClickSignature(logId, 'https://malicious-site.com', sig)).toBe(false);
    });

    it('generates and verifies signed unsubscribe tokens', () => {
      const token = generateUnsubscribeToken('org_ci', 'leader@mondomaine.com');
      const verified = verifyUnsubscribeToken(token);

      expect(verified).not.toBeNull();
      expect(verified?.organizationId).toBe('org_ci');
      expect(verified?.email).toBe('leader@mondomaine.com');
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

  describe('sendTransactionalEmail', () => {
    it('blocks dispatch when recipient is in EmailSuppression list', async () => {
      mockSuppressionFindUnique.mockResolvedValueOnce({
        id: 'supp_1',
        reason: 'UNSUBSCRIBED',
      });
      mockEmailLogCreate.mockResolvedValueOnce({
        id: 'log_suppressed_1',
        createdAt: new Date('2026-11-20T00:00:00Z'),
      });

      const result = await sendTransactionalEmail({
        organizationId: 'org_test',
        to: 'unsubscribed@client.com',
        subject: 'Offre exclusive',
        html: '<p>Profitez de notre offre</p>',
      });

      expect(result.status).toBe('SUPPRESSED');
      expect(result.errorMessage).toContain('Destinataire exclu');
    });

    it('creates EmailLog and dispatches email via configured SMTP', async () => {
      mockSuppressionFindUnique.mockResolvedValueOnce(null);
      mockSmtpFindUnique.mockResolvedValueOnce({
        id: 'smtp_1',
        organizationId: 'org_test',
        providerLabel: 'SES',
        host: 'email-smtp.eu-central-1.amazonaws.com',
        port: 587,
        secure: false,
        username: 'AKIAIOSFODNN7EXAMPLE',
        encryptedPass: encryptSmtpSecret('sesPassword123'),
        fromName: 'Syncrolum Pro',
        fromEmail: 'contact@syncrolum.com',
        isVerified: true,
      });

      mockEmailLogCreate.mockResolvedValueOnce({
        id: 'log_456',
        createdAt: new Date('2026-11-20T00:00:00Z'),
      });

      mockSendMail.mockResolvedValueOnce({ messageId: 'msg_ses_789' });

      const result = await sendTransactionalEmail({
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
