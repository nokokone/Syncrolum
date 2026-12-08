import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { NextRequest } from 'next/server';

// Depuis C-01 (voir .planning/AUDIT_SECURITE.md), requireClinicalAuth
// vérifie réellement le JWT + relecture DB. Pour ces tests unitaires qui
// instancient NextRequest hors contexte Next.js, on mocke le guard pour
// se concentrer sur le comportement métier du handler.
vi.mock('@/lib/clinical/api-helpers', async () => {
  const actual = await vi.importActual<typeof import('@/lib/clinical/api-helpers')>(
    '@/lib/clinical/api-helpers',
  );
  return {
    ...actual,
    requireClinicalAuth: vi.fn().mockResolvedValue(null),
  };
});

// Depuis C-03, /api/webhooks/lot5/payments vérifie une signature HMAC.
// En test on active le mode permissif explicite (LOT5_PAYMENT_WEBHOOK_PERMISSIVE=1)
// pour ne pas avoir à signer chaque requête.
beforeAll(() => {
  process.env.LOT5_PAYMENT_WEBHOOK_PERMISSIVE = '1';
});
afterAll(() => {
  delete process.env.LOT5_PAYMENT_WEBHOOK_PERMISSIVE;
});

import { GET as getInvoices } from './route';
import { POST as postPayment } from '@/app/api/webhooks/lot5/payments/route';
import { PaymentChannel, TransactionStatus } from '@/types/clinical-lot5';

describe('Lot 5 Billing & WavePay Routes', () => {
  it('GET /api/lot5/billing/invoices returns invoices list with correct DTO structure', async () => {
    const req = new NextRequest(
      'http://localhost:3003/api/lot5/billing/invoices?locationId=loc_abj_med_01',
      {
        method: 'GET',
        headers: {
          'x-location-id': 'loc_abj_med_01',
          cookie: 'syncrolum-token=test-session-token',
        },
      },
    );

    const res = await getInvoices(req);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(Array.isArray(json.data)).toBe(true);
    expect(json.data.length).toBeGreaterThan(0);

    const inv = json.data[0];
    expect(inv.invoiceNumber).toBe('INV-2024-00892');
    expect(inv.issuerName).toBe('Clinique Médicale Abidjan Nord');
    expect(inv.debtorName).toBe('Moussa Touré');
    expect(inv.subtotalXof).toBe(30000);
    expect(inv.patientCopayXof).toBe(6000);
    expect(Array.isArray(inv.lineItems)).toBe(true);
  });

  it('POST /api/webhooks/lot5/payments triggers push payment reconciliation', async () => {
    const req = new NextRequest('http://localhost:3003/api/webhooks/lot5/payments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-location-id': 'loc_abj_med_01',
        cookie: 'syncrolum-token=test-session-token',
      },
      body: JSON.stringify({
        transactionRef: `tx_test_${Date.now()}`,
        providerTxRef: 'WAV-CI-998811',
        invoiceNumber: 'INV-2024-00892',
        channel: PaymentChannel.WAVE_MOBILE_MONEY,
        status: TransactionStatus.SUCCEEDED,
        amountXof: 6000,
        feeXof: 0,
        payerPhone: '+225 07 48 92 11 00',
        latencyMs: 142,
      }),
    });

    const res = await postPayment(req);
    expect(res).toBeDefined();
    expect(res!.status).toBe(200);

    const json = await res!.json();
    expect(json.success).toBe(true);
    expect(json.data.transaction).toBeDefined();
    expect(json.data.invoice).toBeDefined();
    expect(json.data.invoice.status).toBe('PAID');
    expect(json.data.invoice.remainingBalanceXof).toBe(0);
    expect(json.data.invoice.receiptNumber).toMatch(/^REC-/);
  });
});
