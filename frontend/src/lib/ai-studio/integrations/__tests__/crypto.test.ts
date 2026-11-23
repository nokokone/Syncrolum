import { describe, it, expect } from 'vitest';
import {
  encryptSecrets,
  decryptSecrets,
  maskSecrets,
  sanitizeIntegrationForClient,
} from '../crypto';

describe('Mission 007 — Integrations Hub Crypto & Security', () => {
  it('encrypts and decrypts secret objects reliably using AES-256-GCM', () => {
    const original = {
      apiKey: 'sk_live_123456789abcdef',
      webhookSecret: 'whsec_987654321fedcba',
    };

    const encrypted = encryptSecrets(original);
    expect(encrypted).toBeDefined();
    expect(typeof encrypted).toBe('string');
    // Format must be iv:authTag:ciphertext
    const parts = encrypted.split(':');
    expect(parts.length).toBe(3);

    const decrypted = decryptSecrets<typeof original>(encrypted);
    expect(decrypted).toEqual(original);
  });

  it('encrypts and decrypts raw string secrets', () => {
    const raw = 'my-super-secret-token-value';
    const encrypted = encryptSecrets(raw);
    const decrypted = decryptSecrets<string>(encrypted);
    expect(decrypted).toBe(raw);
  });

  it('returns null on tampered ciphertext or altered auth tag', () => {
    const original = { token: 'secret-123' };
    const encrypted = encryptSecrets(original);
    const [iv, authTag, ciphertext] = encrypted.split(':');

    // Tamper with ciphertext
    const tamperedCiphertext = ciphertext!.slice(0, -2) + 'ff';
    const tampered = `${iv}:${authTag}:${tamperedCiphertext}`;

    const result = decryptSecrets(tampered);
    expect(result).toBeNull();
  });

  it('masks secrets properly without revealing sensitive data', () => {
    const secrets = {
      shortSecret: '12345',
      longKey: 'sk_live_998877665544332211',
      numberSecret: 42 as any,
    };

    const masked = maskSecrets(secrets);
    expect(masked.shortSecret).toBe('••••••••');
    expect(masked.longKey).toContain('••••••••');
    expect(masked.longKey!.startsWith('sk_')).toBe(true);
    expect(masked.longKey!.endsWith('2211')).toBe(true);
    expect(masked.numberSecret).toBe('••••••••');
  });

  it('guarantees sanitizeIntegrationForClient never exposes encrypted secrets to clients', () => {
    const rawRecord = {
      id: 'int_123',
      projectId: 'proj_456',
      organizationId: 'org_789',
      provider: 'WEBHOOK',
      category: 'EXTERNAL',
      name: 'Webhook Make',
      status: 'CONNECTED',
      enabled: true,
      configJson: { url: 'https://hook.make.com/123' },
      encryptedSecrets: 'iv:tag:ciphertext',
      secretsEncrypted: 'iv:tag:ciphertext',
      lastTestedAt: new Date('2026-11-22T12:00:00Z'),
      lastError: null,
      createdAt: new Date('2026-11-20T10:00:00Z'),
      updatedAt: new Date('2026-11-22T12:00:00Z'),
    };

    const sanitized = sanitizeIntegrationForClient(rawRecord);

    expect(sanitized.id).toBe('int_123');
    expect(sanitized.hasSecrets).toBe(true);
    expect((sanitized as any).encryptedSecrets).toBeUndefined();
    expect((sanitized as any).secretsEncrypted).toBeUndefined();
  });
});
