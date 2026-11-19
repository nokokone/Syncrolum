import { describe, it, expect, beforeEach, vi } from 'vitest';
import { drainAutomations, executeAndFinalize } from './automations';

const mockFindMany = vi.fn();
const mockFindUnique = vi.fn();
const mockUpdate = vi.fn();
const mockUpdateMany = vi.fn();
const mockTransaction = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    automationRun: {
      findMany: (...args: unknown[]) => mockFindMany(...args),
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
      updateMany: (...args: unknown[]) => mockUpdateMany(...args),
    },
    automation: {
      update: (...args: unknown[]) => mockUpdate(...args),
    },
    contact: {
      findFirst: vi.fn().mockResolvedValue({ id: 'c1', tags: [] }),
      update: vi.fn().mockResolvedValue({ id: 'c1' }),
    },
    $transaction: (promises: unknown[]) => mockTransaction(promises),
  },
}));

vi.mock('./workflows', () => ({
  executeWorkflowDAG: vi.fn().mockResolvedValue('COMPLETED'),
}));

describe('Automation Engine Resilience & Zombie Run Recovery (Lease-Based W-01 / W-02)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('executeAndFinalize - Atomic Claiming (Compare-and-Swap & Lease)', () => {
    it('claims and executes a PENDING automation run, setting a 5-minute lease', async () => {
      mockUpdateMany.mockResolvedValueOnce({ count: 1 });
      mockFindUnique.mockResolvedValueOnce({
        id: 'run_1',
        automationId: 'auto_1',
        attempts: 1,
        maxAttempts: 5,
        contextJson: { contactId: 'c1' },
      });
      mockTransaction.mockResolvedValueOnce([{}, {}]);

      const outcome = await executeAndFinalize(
        'run_1',
        'org_1',
        'ADD_TAG',
        { tag: 'VIP' },
        { contactId: 'c1' },
      );

      expect(outcome).toBe('SUCCESS');
      expect(mockUpdateMany).toHaveBeenCalledWith({
        where: {
          id: 'run_1',
          OR: [
            { status: 'PENDING' },
            { status: 'PROCESSING', leaseUntil: { lte: expect.any(Date) } },
          ],
        },
        data: {
          status: 'PROCESSING',
          leaseUntil: expect.any(Date),
          attempts: { increment: 1 },
        },
      });

      // Verify the lease duration is ~5 minutes in the future
      const callData = mockUpdateMany.mock.calls[0]?.[0]?.data;
      expect(callData?.leaseUntil).toBeInstanceOf(Date);
      const leaseDurationMs = (callData.leaseUntil as Date).getTime() - Date.now();
      expect(leaseDurationMs).toBeGreaterThan(4 * 60 * 1000);
      expect(leaseDurationMs).toBeLessThanOrEqual(5 * 60 * 1000 + 1000);
    });

    it('claims and resurrects a stuck PROCESSING zombie run whose lease expired', async () => {
      mockUpdateMany.mockResolvedValueOnce({ count: 1 });
      mockFindUnique.mockResolvedValueOnce({
        id: 'run_zombie',
        automationId: 'auto_1',
        attempts: 2,
        maxAttempts: 5,
        contextJson: { contactId: 'c1' },
      });
      mockTransaction.mockResolvedValueOnce([{}, {}]);

      const outcome = await executeAndFinalize(
        'run_zombie',
        'org_1',
        'ADD_TAG',
        { tag: 'RECOVERED' },
        { contactId: 'c1' },
        'PROCESSING',
      );

      expect(outcome).toBe('SUCCESS');
      expect(mockUpdateMany).toHaveBeenCalledWith({
        where: {
          id: 'run_zombie',
          status: 'PROCESSING',
          leaseUntil: { lte: expect.any(Date) },
        },
        data: {
          status: 'PROCESSING',
          leaseUntil: expect.any(Date),
          attempts: { increment: 1 },
        },
      });
    });

    it('skips execution if another worker currently holds the lock (count === 0)', async () => {
      mockUpdateMany.mockResolvedValueOnce({ count: 0 }); // Claim failed

      const outcome = await executeAndFinalize(
        'run_held',
        'org_1',
        'ADD_TAG',
        { tag: 'BUSY' },
        { contactId: 'c1' },
      );

      expect(outcome).toBe('SKIPPED');
      expect(mockFindUnique).not.toHaveBeenCalled();
    });

    it('releases the lease (leaseUntil: null) upon successful completion', async () => {
      mockUpdateMany.mockResolvedValueOnce({ count: 1 });
      mockFindUnique.mockResolvedValueOnce({
        id: 'run_done',
        automationId: 'auto_1',
        attempts: 1,
        maxAttempts: 5,
        contextJson: { contactId: 'c1' },
      });
      mockTransaction.mockResolvedValueOnce([{}, {}]);

      await executeAndFinalize(
        'run_done',
        'org_1',
        'ADD_TAG',
        { tag: 'DONE' },
        { contactId: 'c1' },
      );

      expect(mockUpdate).toHaveBeenCalledWith({
        where: { id: 'run_done' },
        data: {
          status: 'SUCCESS',
          errorMessage: null,
          leaseUntil: null,
        },
      });
    });
  });

  describe('drainAutomations - Extended Query for Zombie Recovery', () => {
    it('queries both PENDING tasks and stuck PROCESSING tasks with expired lease', async () => {
      mockFindMany.mockResolvedValueOnce([
        {
          id: 'run_pending_1',
          status: 'PENDING',
          automation: {
            organizationId: 'org_1',
            action: 'WORKFLOW_DAG',
            actionConfig: { workflow: { nodes: [], edges: [] } },
          },
          contextJson: { contactId: 'c1' },
        },
        {
          id: 'run_zombie_2',
          status: 'PROCESSING',
          automation: {
            organizationId: 'org_1',
            action: 'WORKFLOW_DAG',
            actionConfig: { workflow: { nodes: [], edges: [] } },
          },
          contextJson: { contactId: 'c1' },
        },
      ]);

      mockUpdateMany.mockResolvedValue({ count: 1 });
      mockFindUnique.mockResolvedValue({
        id: 'run_x',
        automationId: 'auto_1',
        attempts: 1,
        maxAttempts: 5,
        contextJson: { contactId: 'c1' },
      });

      const result = await drainAutomations(50);

      expect(result.processed).toBe(2);
      expect(result.succeeded).toBe(2);

      // Verify the query shape: OR condition with scheduledAt and leaseUntil
      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          OR: [
            { status: 'PENDING', scheduledAt: { lte: expect.any(Date) } },
            { status: 'PROCESSING', leaseUntil: { lte: expect.any(Date) } },
          ],
        },
        orderBy: { scheduledAt: 'asc' },
        take: 50,
        include: {
          automation: {
            select: { organizationId: true, action: true, actionConfig: true },
          },
        },
      });
    });
  });
});
