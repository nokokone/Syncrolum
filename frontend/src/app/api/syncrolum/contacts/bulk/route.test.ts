import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockContactFindMany = vi.fn();
const mockContactUpdate = vi.fn();
const mockContactUpdateMany = vi.fn();
const mockContactDeleteMany = vi.fn();
const mockAutomationFindFirst = vi.fn();
const mockAutomationRunCreate = vi.fn();
const mockTransaction = vi.fn();
const mockExecuteAndFinalize = vi.fn();

vi.mock('../../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) =>
    NextResponse.json({ error: code, message: message ?? code }, { status }),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    contact: {
      findMany: (...args: unknown[]) => mockContactFindMany(...args),
      update: (...args: unknown[]) => mockContactUpdate(...args),
      updateMany: (...args: unknown[]) => mockContactUpdateMany(...args),
      deleteMany: (...args: unknown[]) => mockContactDeleteMany(...args),
    },
    automation: {
      findFirst: (...args: unknown[]) => mockAutomationFindFirst(...args),
    },
    automationRun: {
      create: (...args: unknown[]) => mockAutomationRunCreate(...args),
    },
    $transaction: (promises: unknown[]) => mockTransaction(promises),
  },
}));

vi.mock('@/lib/syncrolum/automations', () => ({
  executeAndFinalize: (...args: unknown[]) => mockExecuteAndFinalize(...args),
}));

beforeEach(() => {
  mockRequireUserAndOrg.mockReset();
  mockContactFindMany.mockReset();
  mockContactUpdate.mockReset();
  mockContactUpdateMany.mockReset();
  mockContactDeleteMany.mockReset();
  mockAutomationFindFirst.mockReset();
  mockAutomationRunCreate.mockReset();
  mockTransaction.mockReset();
  mockExecuteAndFinalize.mockReset();

  mockExecuteAndFinalize.mockResolvedValue('SUCCESS');
  mockTransaction.mockImplementation(async (ops: unknown[]) =>
    Promise.all(ops as Promise<unknown>[]),
  );
});

describe('Bulk Contacts API (/api/syncrolum/contacts/bulk)', () => {
  const orgId = 'org_bulk_test';

  it('rejects unauthenticated or invalid CSRF request', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce(
      NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 }),
    );

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost:3000/api/syncrolum/contacts/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contactIds: ['c1'],
        action: 'SET_STAGE',
        payload: { stage: 'CUSTOMER' },
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('adds tags to multiple contacts (ADD_TAG)', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({ userId: 'u1', organizationId: orgId });
    mockContactFindMany.mockResolvedValueOnce([
      { id: 'c1', tags: ['OLD'] },
      { id: 'c2', tags: ['VIP'] },
    ]);

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost:3000/api/syncrolum/contacts/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contactIds: ['c1', 'c2'],
        action: 'ADD_TAG',
        payload: { tag: 'PROSPECT_CHAUD' },
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.affectedCount).toBe(2);
    expect(mockContactFindMany).toHaveBeenCalledWith({
      where: { id: { in: ['c1', 'c2'] }, organizationId: orgId },
      select: { id: true, tags: true },
    });
    expect(mockTransaction).toHaveBeenCalled();
  });

  it('removes tags from multiple contacts (REMOVE_TAG)', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({ userId: 'u1', organizationId: orgId });
    mockContactFindMany.mockResolvedValueOnce([
      { id: 'c1', tags: ['RELANCE', 'VIP'] },
      { id: 'c2', tags: ['RELANCE'] },
    ]);

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost:3000/api/syncrolum/contacts/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contactIds: ['c1', 'c2'],
        action: 'REMOVE_TAG',
        payload: { tag: 'RELANCE' },
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.affectedCount).toBe(2);
  });

  it('updates stage for multiple contacts (SET_STAGE)', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({ userId: 'u1', organizationId: orgId });
    mockContactUpdateMany.mockResolvedValueOnce({ count: 5 });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost:3000/api/syncrolum/contacts/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contactIds: ['c1', 'c2', 'c3', 'c4', 'c5'],
        action: 'SET_STAGE',
        payload: { stage: 'CUSTOMER' },
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.affectedCount).toBe(5);
    expect(mockContactUpdateMany).toHaveBeenCalledWith({
      where: { id: { in: ['c1', 'c2', 'c3', 'c4', 'c5'] }, organizationId: orgId },
      data: { stage: 'CUSTOMER' },
    });
  });

  it('deletes contacts in bulk (DELETE)', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({ userId: 'u1', organizationId: orgId });
    mockContactDeleteMany.mockResolvedValueOnce({ count: 3 });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost:3000/api/syncrolum/contacts/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contactIds: ['c1', 'c2', 'c3'],
        action: 'DELETE',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.affectedCount).toBe(3);
    expect(mockContactDeleteMany).toHaveBeenCalledWith({
      where: { id: { in: ['c1', 'c2', 'c3'] }, organizationId: orgId },
    });
  });

  it('enrolls contacts into an automation workflow (ENROLL_WORKFLOW)', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({ userId: 'u1', organizationId: orgId });
    mockAutomationFindFirst.mockResolvedValueOnce({
      id: 'auto_1',
      action: 'WORKFLOW_DAG',
      actionConfig: { workflow: { nodes: [], edges: [] } },
    });
    mockContactFindMany.mockResolvedValueOnce([{ id: 'c1' }, { id: 'c2' }]);
    mockAutomationRunCreate.mockResolvedValue({ id: 'run_1' });

    const { POST } = await import('./route');
    const req = new NextRequest('http://localhost:3000/api/syncrolum/contacts/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contactIds: ['c1', 'c2'],
        action: 'ENROLL_WORKFLOW',
        payload: { automationId: 'auto_1' },
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.affectedCount).toBe(2);
    expect(mockAutomationFindFirst).toHaveBeenCalledWith({
      where: { id: 'auto_1', organizationId: orgId },
    });
    expect(mockAutomationRunCreate).toHaveBeenCalledTimes(2);
  });
});
