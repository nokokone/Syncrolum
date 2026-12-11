import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96-bit recommended for GCM
const TAG_LENGTH = 16;

function getEncryptionKey(): Buffer {
  const secret =
    process.env.ENCRYPTION_KEY ||
    process.env.APP_SECRET ||
    'syncrolum-superadmin-master-encryption-key-32b';
  return crypto.createHash('sha256').update(secret).digest();
}

/**
 * Chiffre une chaîne en AES-256-GCM (clés API OpenAI, Anthropic, Gemini, OpenRouter)
 * Format retourné : "ivHex:tagHex:cipherHex"
 */
export function encryptProviderKey(plainText: string): string {
  if (!plainText) return '';
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(plainText, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Déchiffre une chaîne chiffrée en AES-256-GCM
 */
export function decryptProviderKey(cipherPayload: string): string {
  if (!cipherPayload) return '';
  try {
    const parts = cipherPayload.split(':');
    if (parts.length !== 3) return cipherPayload; // Fallback clair si non chiffré

    const iv = Buffer.from(parts[0]!, 'hex');
    const authTag = Buffer.from(parts[1]!, 'hex');
    const encryptedText = parts[2]!;

    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('[AI Studio Governance] Erreur déchiffrement clé API:', err);
    return '';
  }
}

/**
 * Masque une clé API pour affichage sécurisé dans l'UI SuperAdmin
 * Ex: "sk-or-v1-abcdef123456789" -> "sk-or-••••••••6789"
 */
export function maskProviderKey(key?: string | null): string {
  if (!key) return '';
  if (key.length < 8) return '••••••••';
  const prefix = key.slice(0, Math.min(5, key.length - 4));
  const suffix = key.slice(-4);
  return `${'•'.repeat(Math.max(key.length - 4, 4))}${suffix}`;
}

export const encryptSecret = encryptProviderKey;
export const decryptSecret = decryptProviderKey;
export const maskSecret = maskProviderKey;
