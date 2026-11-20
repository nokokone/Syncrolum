import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockOrderCreate = vi.fn();
const mockOrderUpdate = vi.fn();
const mockContactFindFirst = vi.fn();
const mockBictorysCharge = vi.fn();

vi.mock('../../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    order: {
      create: (...args: unknown[]) => mockOrderCreate(...args),
      update: (...args: unknown[]) => mockOrderUpdate(...args),
    },
    contact: {
      findFirst: (...args: unknown[]) => mockContactFindFirst(...args),
    },
  },
}));

vi.mock('@/lib/server/payments/provider-singleton', () => ({
  getProvider: () => ({
    charge: (...args: unknown[]) => mockBictorysCharge(...args),
  }),
  breaker: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    execute: vi.fn(async (fn: any) => fn()),
  },
}));

describe('POST /api/syncrolum/payments/quick-link (P1 Go-Live)', () => {
  beforeEach(() => {
    mockRequireUserAndOrg.mockReset();
    mockOrderCreate.mockReset();
    mockOrderUpdate.mockReset();
    mockContactFindFirst.mockReset();
    mockBictorysCharge.mockReset();
  });

  const validPayload = {
    title: 'Pack Démarrage Leader',
    amountXof: 15_000,
    customerName: 'Kouassi Konan',
    customerPhone: '+2250707070707',
    provider: 'BICTORYS' as const,
  };

  it('rejects with 401/403 when unauthenticated or CSRF invalid', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce(
      NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 }),
    );

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/payments/quick-link', {
      method: 'POST',
      body: JSON.stringify(validPayload),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    const data = await res.json();
    expect(data.error).toBe('UNAUTHORIZED');
  });

  it('rejects with 400 when amount is below 100 XOF or non-integer', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_leader_1',
      organizationId: 'org_leader_ci',
    });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/payments/quick-link', {
      method: 'POST',
      body: JSON.stringify({ ...validPayload, amountXof: 50 }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe('VALIDATION_FAILED');
  });

  it('successfully creates Order (PENDING) scoped to organizationId and returns paymentUrl + whatsappShareUrl (201)', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_leader_1',
      organizationId: 'org_leader_ci',
    });

    const mockOrderId = 'ord_quick_link_999';
    mockOrderCreate.mockResolvedValueOnce({
      id: mockOrderId,
      amount: 15_000,
      currency: 'XOF',
      status: 'PENDING',
      organizationId: 'org_leader_ci',
    });

    const mockPaymentUrl = 'https://pay.bictorys.com/checkout/ch_quick_999';
    mockBictorysCharge.mockResolvedValueOnce({
      providerChargeId: 'bictorys_ch_quick_999',
      paymentUrl: mockPaymentUrl,
    });

    mockOrderUpdate.mockResolvedValueOnce({
      id: mockOrderId,
      providerChargeId: 'bictorys_ch_quick_999',
      paymentUrl: mockPaymentUrl,
    });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/payments/quick-link', {
      method: 'POST',
      body: JSON.stringify(validPayload),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const data = await res.json();

    expect(data.orderId).toBe(mockOrderId);
    expect(data.paymentUrl).toBe(mockPaymentUrl);
    expect(data.amountXof).toBe(15_000);
    expect(data.whatsappShareUrl).toContain('https://wa.me/2250707070707?text=');
    expect(data.whatsappShareUrl).toContain(encodeURIComponent('Bonjour Kouassi Konan, '));
    expect(data.whatsappShareUrl).toContain(encodeURIComponent(mockPaymentUrl));

    expect(mockOrderCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          organizationId: 'org_leader_ci',
          userId: 'user_leader_1',
          amount: 15_000,
          currency: 'XOF',
          status: 'PENDING',
          provider: 'bictorys',
        }),
      }),
    );
  });

  it('marks Order as FAILED and returns 502 when payment provider fails', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_leader_1',
      organizationId: 'org_leader_ci',
    });

    const mockOrderId = 'ord_quick_link_failed';
    mockOrderCreate.mockResolvedValueOnce({
      id: mockOrderId,
      amount: 15_000,
      currency: 'XOF',
      status: 'PENDING',
    });

    mockBictorysCharge.mockRejectedValueOnce(new Error('Bictorys Service Unavailable'));
    mockOrderUpdate.mockResolvedValueOnce({ id: mockOrderId, status: 'FAILED' });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/payments/quick-link', {
      method: 'POST',
      body: JSON.stringify(validPayload),
    });

    const res = await POST(req);
    expect(res.status).toBe(502);
    const data = await res.json();

    expect(data.error).toBe('PAYMENT_PROVIDER_ERROR');
    expect(data.message).toContain('Bictorys Service Unavailable');
    expect(mockOrderUpdate).toHaveBeenCalledWith({
      where: { id: mockOrderId },
      data: { status: 'FAILED' },
    });
  });
});
