// Helpers Playwright pour lire/pousser les cookies d'authentification
// Syncrolum depuis une APIRequestContext. L'application utilise un
// préfixe `syncrolum-` par défaut (COOKIE_PREFIX).
import type { APIResponse } from '@playwright/test';

const COOKIE_PREFIX = process.env.COOKIE_PREFIX ?? 'syncrolum';

/**
 * Parse les Set-Cookie d'une réponse en map { name: value }.
 * Ignore les attributs (Path, Max-Age, HttpOnly, Secure, SameSite…).
 */
export function parseSetCookies(res: APIResponse): Record<string, string> {
  const raw = res.headersArray().filter((h) => h.name.toLowerCase() === 'set-cookie');
  const out: Record<string, string> = {};
  for (const { value } of raw) {
    const [pair] = value.split(';');
    if (!pair) continue;
    const eq = pair.indexOf('=');
    if (eq === -1) continue;
    const name = pair.slice(0, eq).trim();
    const val = pair.slice(eq + 1).trim();
    if (name) out[name] = val;
  }
  return out;
}

export function csrfName(): string {
  return `${COOKIE_PREFIX}-csrf`;
}

export function accessName(): string {
  return `${COOKIE_PREFIX}-token`;
}

export function refreshName(): string {
  return `${COOKIE_PREFIX}-refresh`;
}

export function cookieHeader(cookies: Record<string, string>): string {
  return Object.entries(cookies)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}
