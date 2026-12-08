// Volet 3 — Smoke E2E. Vérifie que l'app répond et que les contrats de
// surface publics restent stables. Tourne contre `pnpm dev` ou une
// preview Vercel (E2E_BASE_URL).
import { expect, test } from '@playwright/test';

test.describe('Smoke', () => {
  test('GET / répond un HTML (200 ou redirection)', async ({ request }) => {
    const res = await request.get('/', { maxRedirects: 0 });
    // page d'accueil = null OU redirige vers /login — accepter 200/3xx
    expect([200, 301, 302, 307, 308]).toContain(res.status());
  });

  test('GET /api/auth/me sans cookie → 401', async ({ request }) => {
    const res = await request.get('/api/auth/me');
    expect(res.status()).toBe(401);
  });

  test('GET /api/workspaces sans cookie → 401 (fix C-02)', async ({ request }) => {
    const res = await request.get('/api/workspaces');
    expect(res.status()).toBe(401);
  });

  test('GET /api/clinical/contacts sans cookie → 401 (fix C-01)', async ({ request }) => {
    const res = await request.get('/api/clinical/contacts');
    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error?.code).toBe('UNAUTHENTICATED');
  });
});
