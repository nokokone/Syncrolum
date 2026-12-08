// Volet 3 — E2E /api/workspaces. Vérifie que la correction C-02 tient :
// l'endpoint refuse les requêtes anonymes, et refuse les mutations sans
// CSRF double-submit.
import { expect, test } from '@playwright/test';

test.describe('/api/workspaces (fix C-02)', () => {
  test('GET sans cookie → 401', async ({ request }) => {
    const res = await request.get('/api/workspaces');
    expect(res.status()).toBe(401);
  });

  test('POST sans cookie → 401 ou 403 (CSRF avant auth, selon routeur)', async ({ request }) => {
    const res = await request.post('/api/workspaces', {
      data: { name: 'E2E Workspace' },
    });
    // verifyCsrf passe en premier dans requireUserAndOrg : on accepte 403
    // (CSRF manquant / Origin absent) et 401 (auth manquante, cas où une
    // future refactor placerait requireAuth avant). Les deux ferment la
    // porte, c'est ce qu'on asserte.
    expect([401, 403]).toContain(res.status());
  });

  test('PATCH sans cookie → 401 ou 403', async ({ request }) => {
    const res = await request.patch('/api/workspaces', {
      data: { id: 'does-not-exist', name: 'x' },
    });
    expect([401, 403]).toContain(res.status());
  });
});
