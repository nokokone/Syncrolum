import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mockProductFindUnique = vi.fn();
const mockContactFindFirst = vi.fn();
const mockContactCreate = vi.fn();
const mockContactUpdate = vi.fn();
const mockOrderCreate = vi.fn();
const mockOrderUpdate = vi.fn();
const mockTransactionCreate = vi.fn();
const mockTransactionUpdate = vi.fn();

vi.mock('@/lib/server/redis', () => ({
  redis: null,
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    product: {
      findUnique: (...args: unknown[]) => mockProductFindUnique(...args),
    },
    contact: {
      findFirst: (...args: unknown[]) => mockContactFindFirst(...args),
      create: (...args: unknown[]) => mockContactCreate(...args),
      update: (...args: unknown[]) => mockContactUpdate(...args),
    },
    order: {
      create: (...args: unknown[]) => mockOrderCreate(...args),
      update: (...args: unknown[]) => mockOrderUpdate(...args),
    },
    transaction: {
      create: (...args: unknown[]) => mockTransactionCreate(...args),
      update: (...args: unknown[]) => mockTransactionUpdate(...args),
    },
  },
}));

beforeEach(() => {
  mockProductFindUnique.mockReset();
  mockContactFindFirst.mockReset();
  mockContactCreate.mockReset();
  mockContactUpdate.mockReset();
  mockOrderCreate.mockReset();
  mockOrderUpdate.mockReset();
  mockTransactionCreate.mockReset();
  mockTransactionUpdate.mockReset();
});

describe('POST /api/public/checkout', () => {
  it('returns 400 on malformed payload', async () => {
    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost:3000/api/public/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ buyerName: 'Jean' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe('VALIDATION_FAILED');
  });

  it('returns 404 if product does not exist', async () => {
    mockProductFindUnique.mockResolvedValueOnce(null);

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost:3000/api/public/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: 'prod_unknown',
        buyerName: 'Moussa Fofana',
        buyerEmail: 'moussa@example.com',
        buyerPhone: '+221771234567',
        gateway: 'BICTORYS',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data.error).toBe('PRODUCT_NOT_FOUND');
  });

  it('creates Contact, Order, Transaction and returns simulated checkoutUrl', async () => {
    mockProductFindUnique.mockResolvedValueOnce({
      id: 'prod_real',
      organizationId: 'org_sub_10',
      name: 'Guide Immobilier',
      priceCents: 25000,
      currency: 'XOF',
      organization: { id: 'org_sub_10', slug: 'immo-agence', name: 'Immo Agence' },
    });

    // Contact does not exist yet -> will create
    mockContactFindFirst.mockResolvedValueOnce(null);
    mockContactCreate.mockResolvedValueOnce({
      id: 'contact_new_1',
      organizationId: 'org_sub_10',
      email: 'buyer@example.com',
      phone: '+221770001122',
    });

    mockOrderCreate.mockResolvedValueOnce({
      id: 'order_123',
      organizationId: 'org_sub_10',
      contactId: 'contact_new_1',
      productId: 'prod_real',
      amount: 25000,
      currency: 'XOF',
      status: 'PENDING',
    });

    mockTransactionCreate.mockResolvedValueOnce({
      id: 'tx_456',
      orderId: 'order_123',
      gateway: 'BICTORYS',
      status: 'PENDING',
    });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost:3000/api/public/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: 'prod_real',
        buyerName: 'Aissatou Sow',
        buyerEmail: 'buyer@example.com',
        buyerPhone: '+221770001122',
        gateway: 'BICTORYS',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const data = await res.json();

    expect(data.ok).toBe(true);
    expect(data.orderId).toBe('order_123');
    expect(data.transactionId).toBe('tx_456');
    expect(data.amount).toBe(25000);
    expect(data.currency).toBe('XOF');
    expect(data.checkoutUrl).toBeDefined();

    expect(mockContactCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: 'org_sub_10',
        email: 'buyer@example.com',
        phone: '+221770001122',
        stage: 'PROSPECT',
      }),
    });
    expect(mockOrderCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: 'org_sub_10',
        contactId: 'contact_new_1',
        amount: 25000,
        currency: 'XOF',
        status: 'PENDING',
      }),
    });
  });

  it('reuses and updates existing contact when email matches', async () => {
    mockProductFindUnique.mockResolvedValueOnce({
      id: 'prod_real',
      organizationId: 'org_sub_10',
      name: 'Guide Immobilier',
      priceCents: 25000,
      currency: 'XOF',
      organization: { id: 'org_sub_10', slug: 'immo-agence', name: 'Immo Agence' },
    });

    // Existing contact without phone
    mockContactFindFirst.mockResolvedValueOnce({
      id: 'contact_existing_1',
      organizationId: 'org_sub_10',
      email: 'buyer@example.com',
      phone: null,
      firstName: null,
      lastName: null,
    });
    mockContactUpdate.mockResolvedValueOnce({
      id: 'contact_existing_1',
      phone: '+221779998877',
      firstName: 'Awa',
      lastName: 'Fall',
    });

    mockOrderCreate.mockResolvedValueOnce({
      id: 'order_124',
      organizationId: 'org_sub_10',
      contactId: 'contact_existing_1',
    });

    mockTransactionCreate.mockResolvedValueOnce({
      id: 'tx_457',
    });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost:3000/api/public/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: 'prod_real',
        buyerName: 'Awa Fall',
        buyerEmail: 'buyer@example.com',
        buyerPhone: '+221779998877',
        gateway: 'BICTORYS',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    expect(mockContactCreate).not.toHaveBeenCalled();
    expect(mockContactUpdate).toHaveBeenCalledWith({
      where: { id: 'contact_existing_1' },
      data: expect.objectContaining({
        phone: '+221779998877',
        firstName: 'Awa',
        lastName: 'Fall',
      }),
    });
  });
});

