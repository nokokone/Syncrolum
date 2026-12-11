import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mockProcessOrderPaymentSuccess = vi.fn();
const mockProcessOrderPaymentFailure = vi.fn();
const mockWebhookLogCreate = vi.fn();

vi.mock('@/lib/syncrolum/payments/orders', () => ({
  processOrderPaymentSuccess: (...args: unknown[]) => mockProcessOrderPaymentSuccess(...args),
  processOrderPaymentFailure: (...args: unknown[]) => mockProcessOrderPaymentFailure(...args),
}));

vi.mock('@/lib/syncrolum/billing/stripe-client', () => ({
  verifyStripeSignature: () => ({ ok: true, timestamp: Date.now() }),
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
  process.env.STRIPE_CONNECT_WEBHOOK_SECRET = 'whsec_test_connect_123';
});

describe('POST /api/webhooks/stripe/connect', () => {
  it('processes payment_intent.succeeded and calls processOrderPaymentSuccess', async () => {
    mockProcessOrderPaymentSuccess.mockResolvedValueOnce({ success: true, orderId: 'order_abc' });

    const { POST } = await import('./route');
    const payload = {
      id: 'evt_stripe_connect_1',
      type: 'payment_intent.succeeded',
      data: {
        object: {
          id: 'pi_test_12345',
          metadata: { orderId: 'order_abc' },
        },
      },
    };

    const req = new NextRequest('http://localhost:3000/api/webhooks/stripe/connect', {
      method: 'POST',
      headers: {
        'stripe-signature': 't=123,v1=valid_sig',
        'content-type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);

    expect(mockProcessOrderPaymentSuccess).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        orderId: 'order_abc',
        gatewayRef: 'pi_test_12345',
        paymentMethod: 'CARD',
      }),
    );
  });

  it('handles replay gracefully with 200 deduped', async () => {
    mockWebhookLogCreate.mockRejectedValueOnce({ code: 'P2002' });

    const { POST } = await import('./route');
    const payload = {
      id: 'evt_replay',
      type: 'payment_intent.succeeded',
      data: { object: { id: 'pi_replay' } },
    };

    const req = new NextRequest('http://localhost:3000/api/webhooks/stripe/connect', {
      method: 'POST',
      headers: {
        'stripe-signature': 't=123,v1=valid_sig',
      },
      body: JSON.stringify(payload),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.replay).toBe(true);
  });
});
