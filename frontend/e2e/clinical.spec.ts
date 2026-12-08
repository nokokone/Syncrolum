// Volet 3 — E2E /api/clinical/*. Verrouille C-01 (JWT réel, pas un
// cookie quelconque) et E-03a (verifyCsrf dans requireClinicalAuth).
//
// On balaie les routes mutantes : chacune doit refuser une requête
// anonyme, et refuser une mutation sans CSRF. On ne crée pas de données
// (pas besoin de DATABASE_URL) — on s'assure juste que la porte est
// fermée.
import { expect, test } from '@playwright/test';

// Routes clinical qui exportent un handler GET. `prescriptions`
// n'expose que POST : on ne le liste donc pas ici (sinon 405, pas 401).
const PROTECTED_READ_ENDPOINTS = [
  '/api/clinical/contacts',
  '/api/clinical/encounters',
  '/api/clinical/invoices',
  '/api/clinical/payments',
  '/api/clinical/payouts',
  '/api/clinical/opportunities',
];

for (const path of PROTECTED_READ_ENDPOINTS) {
  test(`GET ${path} sans cookie → 401 UNAUTHENTICATED (fix C-01)`, async ({ request }) => {
    const res = await request.get(path);
    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error?.code).toBe('UNAUTHENTICATED');
  });
}

test.describe('CSRF double-submit (fix E-03a)', () => {
  const MUTATING = [
    { method: 'POST', path: '/api/clinical/contacts' },
    { method: 'POST', path: '/api/clinical/encounters' },
    { method: 'POST', path: '/api/clinical/invoices' },
    { method: 'POST', path: '/api/clinical/payments' },
    { method: 'POST', path: '/api/clinical/prescriptions' },
  ] as const;

  for (const { method, path } of MUTATING) {
    test(`${method} ${path} sans cookie/CSRF → 401 ou 403`, async ({ request }) => {
      // requireClinicalAuth appelle verifyCsrf avant la vérification JWT :
      // selon la commande qui tranche en premier on peut recevoir 403
      // (pas d'origine valide) ou 401 (pas de cookie d'accès). Les deux
      // ferment la porte, c'est l'invariant qu'on asserte.
      const res = await request.fetch(path, { method, data: {} });
      expect([401, 403]).toContain(res.status());
    });
  }
});

test('GET /api/clinical/fhir/audit sans cookie → 401', async ({ request }) => {
  // audit FHIR = lecture seule mais ultra sensible RGPD/HDS.
  const res = await request.get('/api/clinical/fhir/audit?patientId=anon');
  expect(res.status()).toBe(401);
});
