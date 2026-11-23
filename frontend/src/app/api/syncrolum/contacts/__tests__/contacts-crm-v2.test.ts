import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockContactFindFirst = vi.fn();
const mockContactFindMany = vi.fn();
const mockContactCreate = vi.fn();
const mockContactUpdate = vi.fn();
const mockContactDelete = vi.fn();
const mockContactUpdateMany = vi.fn();
const mockJobCreate = vi.fn();
const mockJobUpdate = vi.fn();
const mockSmartListFindMany = vi.fn();
const mockSmartListCreate = vi.fn();

vi.mock('../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) =>
    NextResponse.json({ error: code, message: message ?? code }, { status }),
  pickDefined: (obj: Record<string, unknown>) => {
    const out: Record<string, unknown> = {};
    for (const k in obj) {
      if (obj[k] !== undefined) out[k] = obj[k];
    }
    return out;
  },
}));

vi.mock('../../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) =>
    NextResponse.json({ error: code, message: message ?? code }, { status }),
  pickDefined: (obj: Record<string, unknown>) => {
    const out: Record<string, unknown> = {};
    for (const k in obj) {
      if (obj[k] !== undefined) out[k] = obj[k];
    }
    return out;
  },
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    contact: {
      findFirst: (...args: unknown[]) => mockContactFindFirst(...args),
      findMany: (...args: unknown[]) => mockContactFindMany(...args),
      create: (...args: unknown[]) => mockContactCreate(...args),
      update: (...args: unknown[]) => mockContactUpdate(...args),
      delete: (...args: unknown[]) => mockContactDelete(...args),
      updateMany: (...args: unknown[]) => mockContactUpdateMany(...args),
    },
    contactBulkActionJob: {
      create: (...args: unknown[]) => mockJobCreate(...args),
      update: (...args: unknown[]) => mockJobUpdate(...args),
    },
    contactSmartList: {
      findMany: (...args: unknown[]) => mockSmartListFindMany(...args),
      create: (...args: unknown[]) => mockSmartListCreate(...args),
    },
  },
}));

describe('Contacts CRM V2 - Backend Engine & API Tests', () => {
  beforeEach(() => {
    mockRequireUserAndOrg.mockReset();
    mockContactFindFirst.mockReset();
    mockContactFindMany.mockReset();
    mockContactCreate.mockReset();
    mockContactUpdate.mockReset();
    mockContactDelete.mockReset();
    mockContactUpdateMany.mockReset();
    mockJobCreate.mockReset();
    mockJobUpdate.mockReset();
    mockSmartListFindMany.mockReset();
    mockSmartListCreate.mockReset();

    mockRequireUserAndOrg.mockResolvedValue({
      userId: 'user_test_1',
      organizationId: 'org_test_1',
    });
    mockJobCreate.mockResolvedValue({ id: 'job_123', status: 'PROCESSING' });
    mockJobUpdate.mockResolvedValue({ id: 'job_123', status: 'COMPLETED' });
  });

  // 1. MOTEUR D'IMPORT CSV
  describe('Moteur d Importation CSV (/api/syncrolum/contacts/import)', () => {
    it('mode CREATE : crée un nouveau contact mais ignore les contacts déjà existants', async () => {
      const { POST } = await import('../import/route');

      // 1er row: existe déjà
      mockContactFindFirst.mockResolvedValueOnce({
        id: 'contact_existing_1',
        email: 'exist@example.com',
        phone: '+2250101',
      });
      // 2eme row: nouveau contact
      mockContactFindFirst.mockResolvedValueOnce(null);
      mockContactCreate.mockResolvedValueOnce({ id: 'contact_new_2' });

      const req = new NextRequest('http://localhost/api/syncrolum/contacts/import', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          rows: [
            { email: 'exist@example.com', firstName: 'Jean' },
            { email: 'new@example.com', firstName: 'Awa' },
          ],
          mode: 'CREATE',
          skipEmptyValues: false,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.summary.created).toBe(1);
      expect(json.summary.skipped).toBe(1);
      expect(mockContactCreate).toHaveBeenCalledTimes(1);
    });

    it('mode CREATE_AND_UPDATE : met à jour l existant et crée le nouveau', async () => {
      const { POST } = await import('../import/route');

      mockContactFindFirst.mockResolvedValueOnce({
        id: 'contact_existing_1',
        email: 'exist@example.com',
        firstName: 'Ancien',
      });
      mockContactUpdate.mockResolvedValueOnce({ id: 'contact_existing_1', firstName: 'Nouveau' });

      mockContactFindFirst.mockResolvedValueOnce(null);
      mockContactCreate.mockResolvedValueOnce({ id: 'contact_created_2' });

      const req = new NextRequest('http://localhost/api/syncrolum/contacts/import', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          rows: [
            { email: 'exist@example.com', firstName: 'Nouveau' },
            { email: 'fresh@example.com', firstName: 'Fresh' },
          ],
          mode: 'CREATE_AND_UPDATE',
          skipEmptyValues: false,
        }),
      });

      const res = await POST(req);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.summary.created).toBe(1);
      expect(json.summary.updated).toBe(1);
      expect(mockContactUpdate).toHaveBeenCalledTimes(1);
      expect(mockContactCreate).toHaveBeenCalledTimes(1);
    });

    it('respect strict de skipEmptyValues=true : une valeur vide entrante n écrase pas la valeur existante', async () => {
      const { POST } = await import('../import/route');

      mockContactFindFirst.mockResolvedValueOnce({
        id: 'contact_existing_1',
        email: 'exist@example.com',
        firstName: 'PrénomPrécieux',
        phone: '+225070707',
      });
      mockContactUpdate.mockResolvedValueOnce({ id: 'contact_existing_1' });

      const req = new NextRequest('http://localhost/api/syncrolum/contacts/import', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          rows: [{ email: 'exist@example.com', firstName: '', phone: '+225090909' }],
          mode: 'UPDATE',
          skipEmptyValues: true,
        }),
      });

      const res = await POST(req);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.summary.updated).toBe(1);

      // Verify that firstName was NOT set to empty/null in the update call
      expect(mockContactUpdate).toHaveBeenCalledWith({
        where: { id: 'contact_existing_1' },
        data: expect.not.objectContaining({ firstName: '' }),
      });
    });
  });

  // 2. SOFT-DELETE ET RESTAURATION
  describe('Soft-Delete & Restauration de Contact', () => {
    it('DELETE /contacts/[id] effectue un soft-delete en configurant deletedAt', async () => {
      mockContactFindFirst.mockResolvedValueOnce({ id: 'contact_to_delete' });
      mockContactUpdate.mockResolvedValueOnce({
        id: 'contact_to_delete',
        deletedAt: new Date(),
      });

      const { DELETE } = await import('../[id]/route');
      const req = new NextRequest('http://localhost/api/syncrolum/contacts/contact_to_delete', {
        method: 'DELETE',
      });

      const res = await DELETE(req, { params: Promise.resolve({ id: 'contact_to_delete' }) });
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(mockContactUpdate).toHaveBeenCalledWith({
        where: { id: 'contact_to_delete' },
        data: { deletedAt: expect.any(Date) },
      });
    });

    it('POST /contacts/[id]/restore restaure le contact en remettant deletedAt à null', async () => {
      mockContactFindFirst.mockResolvedValueOnce({
        id: 'contact_to_restore',
        deletedAt: new Date(),
      });
      mockContactUpdate.mockResolvedValueOnce({
        id: 'contact_to_restore',
        deletedAt: null,
      });

      const { POST } = await import('../[id]/restore/route');
      const req = new NextRequest(
        'http://localhost/api/syncrolum/contacts/contact_to_restore/restore',
        {
          method: 'POST',
        },
      );

      const res = await POST(req, { params: Promise.resolve({ id: 'contact_to_restore' }) });
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(mockContactUpdate).toHaveBeenCalledWith({
        where: { id: 'contact_to_restore' },
        data: { deletedAt: null },
      });
    });

    it('POST /contacts/[id]/restore?permanent=true supprime définitivement le contact', async () => {
      mockContactFindFirst.mockResolvedValueOnce({
        id: 'contact_perm_del',
        deletedAt: new Date(),
      });
      mockContactDelete.mockResolvedValueOnce({ id: 'contact_perm_del' });

      const { POST } = await import('../[id]/restore/route');
      const req = new NextRequest(
        'http://localhost/api/syncrolum/contacts/contact_perm_del/restore?permanent=true',
        {
          method: 'POST',
        },
      );

      const res = await POST(req, { params: Promise.resolve({ id: 'contact_perm_del' }) });
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(mockContactDelete).toHaveBeenCalledWith({
        where: { id: 'contact_perm_del' },
      });
    });
  });

  // 3. MULTI-TENANT ISOLATION
  describe('Isolation Multi-Tenant', () => {
    it('empêche la modification d un contact appartenant à une autre organisation', async () => {
      mockContactFindFirst.mockResolvedValueOnce(null); // Contact not in org_test_1

      const { PATCH } = await import('../[id]/route');
      const req = new NextRequest('http://localhost/api/syncrolum/contacts/contact_other_org', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ firstName: 'Hacker' }),
      });

      const res = await PATCH(req, { params: Promise.resolve({ id: 'contact_other_org' }) });
      expect(res.status).toBe(404);
      expect(mockContactUpdate).not.toHaveBeenCalled();
    });
  });
});
