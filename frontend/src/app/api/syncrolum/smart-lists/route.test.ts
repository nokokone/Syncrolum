import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockSmartListFindMany = vi.fn();
const mockSmartListFindFirst = vi.fn();
const mockSmartListCreate = vi.fn();
const mockSmartListUpdate = vi.fn();
const mockSmartListDelete = vi.fn();

vi.mock('../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) =>
    NextResponse.json({ error: code, message: message ?? code }, { status }),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    smartList: {
      findMany: (...args: unknown[]) => mockSmartListFindMany(...args),
      findFirst: (...args: unknown[]) => mockSmartListFindFirst(...args),
      create: (...args: unknown[]) => mockSmartListCreate(...args),
      update: (...args: unknown[]) => mockSmartListUpdate(...args),
      delete: (...args: unknown[]) => mockSmartListDelete(...args),
    },
  },
}));

beforeEach(() => {
  mockRequireUserAndOrg.mockReset();
  mockSmartListFindMany.mockReset();
  mockSmartListFindFirst.mockReset();
  mockSmartListCreate.mockReset();
  mockSmartListUpdate.mockReset();
  mockSmartListDelete.mockReset();
});

describe('Smart Lists API (/api/syncrolum/smart-lists)', () => {
  const orgId = 'org_sub_99';

  describe('GET /api/syncrolum/smart-lists', () => {
    it('returns smart lists scoped to the organization', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce({
        userId: 'user_1',
        organizationId: orgId,
      });
      mockSmartListFindMany.mockResolvedValueOnce([
        {
          id: 'sl_1',
          name: 'VIP Ivoiriens',
          organizationId: orgId,
          rulesJson: {
            combinator: 'AND',
            rules: [{ field: 'tags', operator: 'CONTAINS', value: 'VIP' }],
          },
        },
      ]);

      const { GET } = await import('./route');
      const req = new NextRequest('http://localhost:3000/api/syncrolum/smart-lists');
      const res = await GET(req);

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.count).toBe(1);
      expect(data.items[0].name).toBe('VIP Ivoiriens');
      expect(mockSmartListFindMany).toHaveBeenCalledWith({
        where: { organizationId: orgId },
        orderBy: { createdAt: 'asc' },
      });
    });
  });

  describe('POST /api/syncrolum/smart-lists', () => {
    it('creates a new smart list with valid rules tree', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce({
        userId: 'user_1',
        organizationId: orgId,
      });
      mockSmartListCreate.mockResolvedValueOnce({
        id: 'sl_new_1',
        name: 'Clients Actifs 30j',
        organizationId: orgId,
        rulesJson: {
          combinator: 'AND',
          rules: [{ field: 'stage', operator: 'EQUALS', value: 'CUSTOMER' }],
        },
      });

      const { POST } = await import('./route');
      const req = new NextRequest('http://localhost:3000/api/syncrolum/smart-lists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Clients Actifs 30j',
          rulesJson: {
            combinator: 'AND',
            rules: [{ field: 'stage', operator: 'EQUALS', value: 'CUSTOMER' }],
          },
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.smartList.id).toBe('sl_new_1');
      expect(mockSmartListCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          organizationId: orgId,
          name: 'Clients Actifs 30j',
        }),
      });
    });

    it('rejects creation when name is empty', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce({
        userId: 'user_1',
        organizationId: orgId,
      });

      const { POST } = await import('./route');
      const req = new NextRequest('http://localhost:3000/api/syncrolum/smart-lists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: '',
          rulesJson: { combinator: 'AND', rules: [] },
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBe('VALIDATION_FAILED');
    });
  });

  describe('PATCH & DELETE /api/syncrolum/smart-lists/[id]', () => {
    it('updates name and rules on PATCH', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce({
        userId: 'user_1',
        organizationId: orgId,
      });
      mockSmartListFindFirst.mockResolvedValueOnce({ id: 'sl_1' });
      mockSmartListUpdate.mockResolvedValueOnce({
        id: 'sl_1',
        name: 'Nouveau Nom',
      });

      const { PATCH } = await import('./[id]/route');
      const req = new NextRequest('http://localhost:3000/api/syncrolum/smart-lists/sl_1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Nouveau Nom' }),
      });

      const res = await PATCH(req, { params: Promise.resolve({ id: 'sl_1' }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.smartList.name).toBe('Nouveau Nom');
    });

    it('deletes smart list on DELETE', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce({
        userId: 'user_1',
        organizationId: orgId,
      });
      mockSmartListFindFirst.mockResolvedValueOnce({ id: 'sl_1' });
      mockSmartListDelete.mockResolvedValueOnce({ id: 'sl_1' });

      const { DELETE } = await import('./[id]/route');
      const req = new NextRequest('http://localhost:3000/api/syncrolum/smart-lists/sl_1', {
        method: 'DELETE',
      });

      const res = await DELETE(req, { params: Promise.resolve({ id: 'sl_1' }) });
      expect(res.status).toBe(200);
      expect(mockSmartListDelete).toHaveBeenCalledWith({ where: { id: 'sl_1' } });
    });
  });
});
