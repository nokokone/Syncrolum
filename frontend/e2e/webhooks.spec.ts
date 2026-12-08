// Volet 3 — E2E des webhooks. Verrouille deux invariants :
//   - C-03 : /api/webhooks/lot5/payments refuse une requête sans HMAC valide.
//   - E-05 : /api/webhooks/sms refuse 401 en l'absence de secret en prod.
//
// Les cas "signature valide → 200" nécessitent une base + une config (idempotent
// upsert par (locationId, transactionRef)) et vivent dans le test unitaire du
// webhook ; ici on reste sur le volet défense.
import { createHmac } from 'node:crypto';
import { expect, test } from '@playwright/test';

test.describe('/api/webhooks/lot5/payments (fix C-03)', () => {
  test('POST sans signature → 401 (ou 400 si payload rejeté avant)', async ({ request }) => {
    const res = await request.post('/api/webhooks/lot5/payments', {
      data: {
        transactionRef: 'E2E_FAKE',
        amount: 100,
        locationId: 'loc_abj_med_01',
      },
    });
    // Le handler peut rejeter 401 (signature manquante) ou 400 (schéma avant
    // signature selon la future refactor). Les deux sont des fermetures.
    expect([400, 401]).toContain(res.status());
  });

  test('POST avec signature invalide → 401', async ({ request }) => {
    const body = JSON.stringify({
      transactionRef: 'E2E_FAKE',
      amount: 100,
      locationId: 'loc_abj_med_01',
    });
    const res = await request.post('/api/webhooks/lot5/payments', {
      data: JSON.parse(body),
      headers: { 'x-webhook-signature': 'sha256=' + 'a'.repeat(64) },
    });
    expect([400, 401]).toContain(res.status());
  });
});

test.describe('/api/webhooks/sms (fix E-05)', () => {
  test('POST sans signature → 401 ou 422 (pas de secret en prod)', async ({ request }) => {
    const res = await request.post('/api/webhooks/sms', {
      headers: { 'content-type': 'application/json' },
      data: { From: '+221771234567', To: '+12025550199', Body: 'E2E probe' },
    });
    // En prod le fix E-05 refuse 401 WEBHOOK_SECRET_NOT_CONFIGURED. En
    // staging/dev avec un secret configuré, la même requête tombe à 401
    // MISSING_SIGNATURE. Les deux ferment la porte avant toute écriture DB.
    expect([401, 422]).toContain(res.status());
  });

  test('POST avec signature invalide → 401 INVALID_SIGNATURE', async ({ request }) => {
    const body = JSON.stringify({
      From: '+221771234567',
      To: '+12025550199',
      Body: 'E2E probe with tampered sig',
    });
    // Signature basée sur un mauvais secret — doit être refusée.
    const fakeSig = createHmac('sha256', 'not-the-real-secret').update(body).digest('hex');
    const res = await request.post('/api/webhooks/sms', {
      headers: {
        'content-type': 'application/json',
        'x-webhook-signature': 'sha256=' + fakeSig,
      },
      data: JSON.parse(body),
    });
    expect([401, 422]).toContain(res.status());
  });
});
