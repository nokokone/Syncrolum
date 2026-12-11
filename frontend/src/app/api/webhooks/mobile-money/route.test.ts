import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import crypto from 'node:crypto';

const mockProcessOrderPaymentSuccess = vi.fn();
const mockProcessOrderPaymentFailure = vi.fn();
const mockWebhookLogCreate = vi.fn();

vi.mock('@/lib/syncrolum/payments/orders', () => ({
  processOrderPaymentSuccess: (...args: unknown[]) => mockProcessOrderPaymentSuccess(...args),
  processOrderPaymentFailure: (...args: unknown[]) => mockProcessOrderPaymentFailure(...args),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    webhookLog: {
      create: (...args: unknown[]) => mockWebhookLogCreate(...args),
    },
    $transaction: (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        webhookLog: {
          create: (...args: unknown[]) => mockWebhookLogCreate(...args),
        },
      }),
  },
}));

beforeEach(() => {
  mockProcessOrderPaymentSuccess.mockReset();
  mockProcessOrderPaymentFailure.mockReset();
  mockWebhookLogCreate.mockReset();
  process.env.MOBILE_MONEY_WEBHOOK_SECRET = 'secret_test_mm_key_123';
});

describe('POST /api/webhooks/mobile-money', () => {
  it('authenticates HMAC-SHA512 Paystack signature and passes Order to PAID via processOrderPaymentSuccess', async () => {
    mockProcessOrderPaymentSuccess.mockResolvedValueOnce({ success: true, orderId: 'ord_123' });

    const payload = {
      event: 'charge.success',
      data: {
        id: 9999,
        reference: 'bictorys_ref_789',
        channel: 'mobile_money',
        metadata: { orderId: 'ord_123' },
      },
    };

    const rawBody = JSON.stringify(payload);
    const hash = crypto
      .createHmac('sha512', 'secret_test_mm_key_123')
      .update(rawBody)
      .digest('hex');

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost:3000/api/webhooks/mobile-money', {
      method: 'POST',
      headers: {
        'x-paystack-signature': hash,
        'content-type': 'application/json',
      },
      body: rawBody,
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);

    expect(mockProcessOrderPaymentSuccess).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        orderId: 'ord_123',
        gatewayRef: 'bictorys_ref_789',
        paymentMethod: 'mobile_money',
      }),
    );
  });

  it('authenticates HMAC-SHA256 Wave/Bictorys signature and passes Order to PAID', async () => {
    mockProcessOrderPaymentSuccess.mockResolvedValueOnce({
      success: true,
      orderId: 'ord_wave_555',
    });

    const payload = {
      status: 'succeeded',
      charge_id: 'wave_charge_444',
      operator: 'WAVE',
      metadata: { orderId: 'ord_wave_555' },
    };

    const rawBody = JSON.stringify(payload);
    const hash = crypto
      .createHmac('sha256', 'secret_test_mm_key_123')
      .update(rawBody)
      .digest('hex');

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost:3000/api/webhooks/mobile-money', {
      method: 'POST',
      headers: {
        'x-webhook-signature': hash,
        'content-type': 'application/json',
      },
      body: rawBody,
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);

    expect(mockProcessOrderPaymentSuccess).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        orderId: 'ord_wave_555',
        gatewayRef: 'wave_charge_444',
      }),
    );
  });

  it('rejects invalid signature with 401', async () => {
    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost:3000/api/webhooks/mobile-money', {
      method: 'POST',
      headers: {
        'x-webhook-signature': 'invalid_tampered_signature',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ reference: 'test' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    const data = await res.json();
    expect(data.error).toBe('INVALID_SIGNATURE');
  });
});
