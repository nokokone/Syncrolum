// Thin wrapper on top of lib/server/crypto so SocialConnection stores
// tokens encrypted at rest with the same ENCRYPTION_KEY the SMS module
// uses. We never write OAuth refresh tokens in plaintext to the DB.
import { encrypt as rawEncrypt, decrypt as rawDecrypt } from '@/lib/server/crypto';
import type { Tokens } from './types';

function key(): string {
  const k = process.env.ENCRYPTION_KEY;
  if (!k) throw new Error('ENCRYPTION_KEY env is required to store social OAuth tokens');
  return k;
}

export function encryptTokens(tokens: Tokens): string {
  return rawEncrypt(JSON.stringify(tokens), key());
}

export function decryptTokens(ciphertext: string): Tokens {
  return JSON.parse(rawDecrypt(ciphertext, key())) as Tokens;
}

export function encryptionConfigured(): boolean {
  return !!process.env.ENCRYPTION_KEY;
}
