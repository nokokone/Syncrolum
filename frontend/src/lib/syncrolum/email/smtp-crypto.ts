import crypto from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Standard for GCM
const TAG_LENGTH = 16;

function getEncryptionKey(): Buffer {
  const secret =
    process.env.SMTP_ENCRYPTION_KEY || process.env.ENCRYPTION_KEY || process.env.SESSION_SECRET;

  if (!secret) {
    throw new Error('SMTP_ENCRYPTION_KEY manquante ou non configurée sur le serveur');
  }

  // Si hex 64 caractères (32 octets), conversion directe
  if (/^[0-9a-fA-F]{64}$/.test(secret)) {
    return Buffer.from(secret, 'hex');
  }

  // Sinon dérivation SHA-256 stricte à 32 octets
  return crypto.createHash('sha256').update(secret).digest();
}

/**
 * Chiffre un secret SMTP en AES-256-GCM (IV 12 octets + AuthTag 16 octets)
 * Format : "iv:tag:ciphertext" encodé en hexadécimal
 */
export function encryptSmtpSecret(plain: string): string {
  if (!plain) throw new Error('Impossible de chiffrer un mot de passe vide');
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = getEncryptionKey();
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Déchiffre un secret SMTP chiffré en AES-256-GCM.
 * Lève une exception si l'AuthTag est altéré ou si le format est invalide.
 */
export function decryptSmtpSecret(payload: string): string {
  if (!payload || typeof payload !== 'string') {
    throw new Error('Payload chiffré invalide');
  }

  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw new Error('Format de mot de passe chiffré invalide (attendu: iv:tag:ciphertext)');
  }

  const [ivHex, tagHex, ciphertextHex] = parts;
  const iv = Buffer.from(ivHex!, 'hex');
  const tag = Buffer.from(tagHex!, 'hex');
  const ciphertext = Buffer.from(ciphertextHex!, 'hex');

  if (iv.length !== IV_LENGTH || tag.length !== TAG_LENGTH) {
    throw new Error('Longueur IV ou AuthTag invalide pour AES-256-GCM');
  }

  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

/**
 * Hash SHA-256 pour le stockage sécurisé des clés d'API (façon Resend / Stripe)
 */
export function hashApiKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey).digest('hex');
}

/**
 * Génère une clé d'API Syncrolum (ex. sk_sync_live_...) retournée une seule fois
 */
export function generateApiKey(isLive = true): {
  rawKey: string;
  keyPrefix: string;
  keyHash: string;
} {
  const envPrefix = isLive ? 'live' : 'test';
  const randomHex = crypto.randomBytes(24).toString('hex');
  const rawKey = `sk_sync_${envPrefix}_${randomHex}`;
  const keyPrefix = `sk_sync_${envPrefix}_${randomHex.slice(0, 4)}...`;
  const keyHash = hashApiKey(rawKey);

  return { rawKey, keyPrefix, keyHash };
}
