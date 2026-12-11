import crypto from 'crypto';
import type { AIStudioIntegrationDTO } from './types';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits for GCM recommended

function getEncryptionKey(): Buffer {
  const rawKey =
    process.env.AI_STUDIO_ENCRYPTION_KEY ||
    process.env.ENCRYPTION_KEY ||
    process.env.JWT_SECRET ||
    'syncrolum-ai-studio-sec-enc-key-32b-default-salt-2026';

  // Always derive a strictly 32-byte key via SHA-256
  return crypto.createHash('sha256').update(rawKey).digest();
}

/**
 * Encrypts sensitive credentials (API tokens, webhook signing keys, etc.) using AES-256-GCM.
 * Output format: `<ivHex>:<authTagHex>:<ciphertextHex>`
 */
export function encryptSecrets(secrets: Record<string, unknown> | string): string {
  const text = typeof secrets === 'string' ? secrets : JSON.stringify(secrets);
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = getEncryptionKey();

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypts sensitive credentials using AES-256-GCM.
 * Returns the parsed JSON or raw string, or null if decryption fails / integrity check fails.
 */
export function decryptSecrets<T = Record<string, unknown>>(
  encryptedStr?: string | null,
): T | null {
  if (!encryptedStr || typeof encryptedStr !== 'string') return null;

  const parts = encryptedStr.split(':');
  if (parts.length !== 3) return null;

  const [ivHex, authTagHex, ciphertextHex] = parts;
  if (!ivHex || !authTagHex || !ciphertextHex) return null;

  try {
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const key = getEncryptionKey();

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(ciphertextHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    try {
      return JSON.parse(decrypted) as T;
    } catch {
      return decrypted as unknown as T;
    }
  } catch {
    // Decryption failed or authentication tag mismatch
    return null;
  }
}

/**
 * Replaces values of sensitive fields with masked strings (e.g. sk-••••••••1234).
 */
export function maskSecrets(secrets: Record<string, unknown>): Record<string, string> {
  const masked: Record<string, string> = {};
  for (const [key, val] of Object.entries(secrets)) {
    if (typeof val === 'string') {
      if (val.length <= 8) {
        masked[key] = '••••••••';
      } else {
        const start = val.slice(0, 3);
        const end = val.slice(-4);
        masked[key] = `${start}••••••••${end}`;
      }
    } else if (val !== null && val !== undefined) {
      masked[key] = '••••••••';
    }
  }
  return masked;
}

/**
 * Sanitizes an AIStudioIntegration model from Prisma for client output.
 * Guarantees that neither `encryptedSecrets` nor `secretsEncrypted` are ever sent in the response.
 */
export function sanitizeIntegrationForClient(integration: {
  id: string;
  projectId: string;
  organizationId: string | null;
  provider: string;
  category: string;
  name: string;
  status: string;
  enabled: boolean;
  configJson: unknown;
  encryptedSecrets?: string | null;
  secretsEncrypted?: string | null;
  lastTestedAt?: Date | null;
  lastError?: string | null;
  createdAt: Date;
  updatedAt: Date;
}): AIStudioIntegrationDTO {
  const hasSecrets = Boolean(integration.encryptedSecrets || integration.secretsEncrypted);

  return {
    id: integration.id,
    projectId: integration.projectId,
    organizationId: integration.organizationId,
    provider: integration.provider as AIStudioIntegrationDTO['provider'],
    category: integration.category as AIStudioIntegrationDTO['category'],
    name: integration.name,
    status: integration.status as AIStudioIntegrationDTO['status'],
    enabled: integration.enabled,
    configJson: (integration.configJson as AIStudioIntegrationDTO['configJson']) || {},
    hasSecrets,
    lastTestedAt: integration.lastTestedAt ? integration.lastTestedAt.toISOString() : null,
    lastError: integration.lastError || null,
    createdAt: integration.createdAt.toISOString(),
    updatedAt: integration.updatedAt.toISOString(),
  };
}
