import { encrypt as rawEncrypt, decrypt as rawDecrypt } from '@/lib/server/crypto';

function key(): string {
  const k = process.env.ENCRYPTION_KEY;
  if (!k) throw new Error('ENCRYPTION_KEY env is required to store SMS provider credentials');
  return k;
}

export function encryptCredentials(obj: Record<string, unknown>): string {
  return rawEncrypt(JSON.stringify(obj), key());
}

export function decryptCredentials<T = Record<string, unknown>>(ciphertext: string): T {
  return JSON.parse(rawDecrypt(ciphertext, key())) as T;
}

export function encryptionConfigured(): boolean {
  return !!process.env.ENCRYPTION_KEY;
}
