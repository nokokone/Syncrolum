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

describe('POST /api/syncrolum/payments/links', () => {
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
    description: 'Adhésion réseau + Kit produits',
  };

  it('rejects with 401/403 when authentication or CSRF check fails', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce(
      NextResponse.json({ error: 'CSRF_INVALID' }, { status: 403 }),
    );

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/payments/links', {
      method: 'POST',
      body: JSON.stringify(validPayload),
    });

    const res = await POST(req);
    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.error).toBe('CSRF_INVALID');
  });

  it('rejects with 400 when amount is invalid (under 100 or non-integer)', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_leader',
      organizationId: 'org_abidjan',
    });

    const { POST } = await import('./route');
    const reqUnder100 = new NextRequest('http://localhost/api/syncrolum/payments/links', {
      method: 'POST',
      body: JSON.stringify({ ...validPayload, amountXof: 50 }),
    });

    const resUnder100 = await POST(reqUnder100);
    expect(resUnder100.status).toBe(400);
    const data1 = await resUnder100.json();
    expect(data1.error).toBe('VALIDATION_FAILED');

    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_leader',
      organizationId: 'org_abidjan',
    });

    const reqDecimal = new NextRequest('http://localhost/api/syncrolum/payments/links', {
      method: 'POST',
      body: JSON.stringify({ ...validPayload, amountXof: 1500.5 }),
    });

    const resDecimal = await POST(reqDecimal);
    expect(resDecimal.status).toBe(400);
  });

  it('rejects with 404 when contactId does not exist in the caller organization', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_leader',
      organizationId: 'org_abidjan',
    });
    mockContactFindFirst.mockResolvedValueOnce(null);

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/payments/links', {
      method: 'POST',
      body: JSON.stringify({
        ...validPayload,
        contactId: 'c0a80101-0000-0000-0000-000000000001',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data.error).toBe('CONTACT_NOT_FOUND');
  });

  it('successfully creates Order scoped to organization and returns Bictorys paymentUrl (201)', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_leader',
      organizationId: 'org_abidjan',
    });

    const mockOrderId = 'ord_payment_link_123';
    mockOrderCreate.mockResolvedValueOnce({
      id: mockOrderId,
      amount: 15_000,
      currency: 'XOF',
      status: 'PENDING',
      organizationId: 'org_abidjan',
    });

    mockBictorysCharge.mockResolvedValueOnce({
      providerChargeId: 'bictorys_ch_abc999',
      paymentUrl: 'https://pay.bictorys.com/checkout/ch_abc999',
    });

    mockOrderUpdate.mockResolvedValueOnce({
      id: mockOrderId,
      providerChargeId: 'bictorys_ch_abc999',
      paymentUrl: 'https://pay.bictorys.com/checkout/ch_abc999',
    });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/payments/links', {
      method: 'POST',
      body: JSON.stringify(validPayload),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const data = await res.json();

    expect(data.orderId).toBe(mockOrderId);
    expect(data.paymentUrl).toBe('https://pay.bictorys.com/checkout/ch_abc999');
    expect(data.amountXof).toBe(15_000);
    expect(data.currency).toBe('XOF');
    expect(data.status).toBe('PENDING');

    // Vérifie que la commande est bien scopée sur org_abidjan
    expect(mockOrderCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          organizationId: 'org_abidjan',
          userId: 'user_leader',
          amount: 15_000,
          currency: 'XOF',
          status: 'PENDING',
        }),
      }),
    );

    // Vérifie l'appel Bictorys avec externalRef = orderId
    expect(mockBictorysCharge).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 15_000,
        currency: 'XOF',
        externalRef: mockOrderId,
      }),
    );
  });

  it('handles Bictorys provider failures gracefully and marks order as FAILED (502)', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_leader',
      organizationId: 'org_abidjan',
    });

    const mockOrderId = 'ord_payment_link_failed';
    mockOrderCreate.mockResolvedValueOnce({
      id: mockOrderId,
      amount: 15_000,
      currency: 'XOF',
      status: 'PENDING',
    });

    mockBictorysCharge.mockRejectedValueOnce(new Error('Gateway Timeout (504)'));
    mockOrderUpdate.mockResolvedValueOnce({ id: mockOrderId, status: 'FAILED' });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/payments/links', {
      method: 'POST',
      body: JSON.stringify(validPayload),
    });

    const res = await POST(req);
    expect(res.status).toBe(502);
    const data = await res.json();

    expect(data.error).toBe('PAYMENT_PROVIDER_ERROR');
    expect(data.message).toContain('Gateway Timeout (504)');
    expect(mockOrderUpdate).toHaveBeenCalledWith({
      where: { id: mockOrderId },
      data: { status: 'FAILED' },
    });
  });
});
