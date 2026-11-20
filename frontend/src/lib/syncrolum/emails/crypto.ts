import crypto from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Standard for GCM

function getEncryptionKey(): Buffer {
  const secret =
    process.env.ENCRYPTION_KEY || process.env.SESSION_SECRET || 'syncrolum-default-secret-key-32b!';
  // Hash to ensure strictly 32 bytes for aes-256-gcm
  return crypto.createHash('sha256').update(secret).digest();
}

/**
 * Chiffre une chaîne (ex: mot de passe SMTP) en AES-256-GCM.
 * Format de sortie : "iv:tag:ciphertext" encodé en hex.
 */
export function encryptSmtpPassword(plaintext: string): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = getEncryptionKey();
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Déchiffre un mot de passe SMTP chiffré en AES-256-GCM.
 */
export function decryptSmtpPassword(encryptedString: string): string {
  const parts = encryptedString.split(':');
  if (parts.length !== 3) {
    throw new Error('Format de mot de passe chiffré invalide');
  }

  const [ivHex, tagHex, ciphertextHex] = parts;
  const iv = Buffer.from(ivHex!, 'hex');
  const tag = Buffer.from(tagHex!, 'hex');
  const ciphertext = Buffer.from(ciphertextHex!, 'hex');

  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}
