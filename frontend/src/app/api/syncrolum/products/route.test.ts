import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockProductFindMany = vi.fn();
const mockProductCreate = vi.fn();
const mockProductFindFirst = vi.fn();
const mockProductUpdate = vi.fn();
const mockProductDelete = vi.fn();
const mockOrderFindFirst = vi.fn();

vi.mock('../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) =>
    NextResponse.json({ error: code, message: message ?? code }, { status }),
  pickDefined: <T extends Record<string, unknown>>(obj: T) => {
    const res: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined) res[k] = v;
    }
    return res;
  },
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    product: {
      findMany: (...args: unknown[]) => mockProductFindMany(...args),
      findFirst: (...args: unknown[]) => mockProductFindFirst(...args),
      create: (...args: unknown[]) => mockProductCreate(...args),
      update: (...args: unknown[]) => mockProductUpdate(...args),
      delete: (...args: unknown[]) => mockProductDelete(...args),
    },
    order: {
      findFirst: (...args: unknown[]) => mockOrderFindFirst(...args),
    },
  },
}));

beforeEach(() => {
  mockRequireUserAndOrg.mockReset();
  mockProductFindMany.mockReset();
  mockProductCreate.mockReset();
  mockProductFindFirst.mockReset();
  mockProductUpdate.mockReset();
  mockProductDelete.mockReset();
  mockOrderFindFirst.mockReset();
});

describe('Products API (/api/syncrolum/products)', () => {
  describe('GET /api/syncrolum/products', () => {
    it('returns products list scoped to the tenant organization', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce({
        userId: 'user_1',
        organizationId: 'org_sub_1',
      });
      mockProductFindMany.mockResolvedValueOnce([
        {
          id: 'prod_1',
          name: 'Pack Formation Pro',
          priceCents: 50000,
          currency: 'XOF',
          organizationId: 'org_sub_1',
          _count: { orders: 3 },
        },
      ]);

      const { GET } = await import('./route');
      const req = new NextRequest('http://localhost:3000/api/syncrolum/products');
      const res = await GET(req);

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.count).toBe(1);
      expect(data.items[0].name).toBe('Pack Formation Pro');
      expect(mockProductFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ organizationId: 'org_sub_1' }),
        }),
      );
    });
  });

  describe('POST /api/syncrolum/products', () => {
    it('creates a new product successfully with 201', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce({
        userId: 'user_1',
        organizationId: 'org_sub_1',
      });
      mockProductCreate.mockResolvedValueOnce({
        id: 'prod_new',
        organizationId: 'org_sub_1',
        name: 'Abonnement Coaching VIP',
        description: 'Accompagnement mensuel',
        priceCents: 150000,
        currency: 'XOF',
        isRecurring: true,
        stripePriceId: null,
      });

      const { POST } = await import('./route');
      const req = new NextRequest('http://localhost:3000/api/syncrolum/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Abonnement Coaching VIP',
          description: 'Accompagnement mensuel',
          priceCents: 150000,
          currency: 'XOF',
          isRecurring: true,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.product.id).toBe('prod_new');
      expect(data.product.priceCents).toBe(150000);
      expect(mockProductCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          organizationId: 'org_sub_1',
          name: 'Abonnement Coaching VIP',
          priceCents: 150000,
        }),
      });
    });

    it('returns 400 when name is missing or invalid', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce({
        userId: 'user_1',
        organizationId: 'org_sub_1',
      });

      const { POST } = await import('./route');
      const req = new NextRequest('http://localhost:3000/api/syncrolum/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceCents: 1000,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
    });
  });

  describe('PATCH & DELETE /api/syncrolum/products/[id]', () => {
    it('updates product fields on PATCH', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce({
        userId: 'user_1',
        organizationId: 'org_sub_1',
      });
      mockProductFindFirst.mockResolvedValueOnce({ id: 'prod_1' });
      mockProductUpdate.mockResolvedValueOnce({
        id: 'prod_1',
        name: 'Nom Modifié',
        priceCents: 75000,
      });

      const { PATCH } = await import('./[id]/route');
      const req = new NextRequest('http://localhost:3000/api/syncrolum/products/prod_1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Nom Modifié', priceCents: 75000 }),
      });

      const res = await PATCH(req, { params: Promise.resolve({ id: 'prod_1' }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.product.name).toBe('Nom Modifié');
    });

    it('rejects deletion with 409 if paid orders exist', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce({
        userId: 'user_1',
        organizationId: 'org_sub_1',
      });
      mockProductFindFirst.mockResolvedValueOnce({ id: 'prod_1' });
      mockOrderFindFirst.mockResolvedValueOnce({ id: 'order_paid_1' }); // Paid order exists

      const { DELETE } = await import('./[id]/route');
      const req = new NextRequest('http://localhost:3000/api/syncrolum/products/prod_1', {
        method: 'DELETE',
      });

      const res = await DELETE(req, { params: Promise.resolve({ id: 'prod_1' }) });
      expect(res.status).toBe(409);
      expect(mockProductDelete).not.toHaveBeenCalled();
    });

    it('deletes successfully when no paid orders exist', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce({
        userId: 'user_1',
        organizationId: 'org_sub_1',
      });
      mockProductFindFirst.mockResolvedValueOnce({ id: 'prod_1' });
      mockOrderFindFirst.mockResolvedValueOnce(null); // No paid orders
      mockProductDelete.mockResolvedValueOnce({ id: 'prod_1' });

      const { DELETE } = await import('./[id]/route');
      const req = new NextRequest('http://localhost:3000/api/syncrolum/products/prod_1', {
        method: 'DELETE',
      });

      const res = await DELETE(req, { params: Promise.resolve({ id: 'prod_1' }) });
      expect(res.status).toBe(200);
      expect(mockProductDelete).toHaveBeenCalledWith({ where: { id: 'prod_1' } });
    });
  });
});

