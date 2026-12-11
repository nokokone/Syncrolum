import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  createSmartList,
  fetchFilteredContacts,
  updateSmartList,
  deleteSmartList,
} from './smart-lists';
import type { SmartListRules } from '@/lib/syncrolum/filters/types';

const mockRevalidatePath = vi.fn();
const mockSmartListCreate = vi.fn();
const mockSmartListFindUnique = vi.fn();
const mockSmartListUpdate = vi.fn();
const mockSmartListDelete = vi.fn();
const mockContactFindMany = vi.fn();

// Isolation multi-tenant : l'action authentifie l'appelant et vérifie son accès
// à l'organisation. Ici on simule un membre autorisé de l'organisation demandée.
vi.mock('@/lib/server/tenant/action-org', () => ({
  requireActionOrg: vi.fn(async (orgId?: string | null) => ({
    userId: 'user_test',
    organizationId: orgId || 'org_resolved',
  })),
}));

vi.mock('next/cache', () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    smartList: {
      create: (...args: unknown[]) => mockSmartListCreate(...args),
      findUnique: (...args: unknown[]) => mockSmartListFindUnique(...args),
      update: (...args: unknown[]) => mockSmartListUpdate(...args),
      delete: (...args: unknown[]) => mockSmartListDelete(...args),
    },
    contact: {
      findMany: (...args: unknown[]) => mockContactFindMany(...args),
    },
  },
}));

describe('Smart Lists Server Actions', () => {
  const orgId = 'org_test_123';
  const otherOrgId = 'org_other_456';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createSmartList', () => {
    it('creates a new smart list and revalidates /app/contacts path', async () => {
      const rules: SmartListRules = {
        baseGroup: {
          logicalOperator: 'AND',
          rules: [{ field: 'contact.stage', operator: 'EQUALS', value: 'LEAD' }],
        },
      };

      const mockResult = {
        id: 'sl_001',
        organizationId: orgId,
        name: 'Leads Chauds',
        rulesJson: rules,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockSmartListCreate.mockResolvedValueOnce(mockResult);

      const res = await createSmartList(orgId, 'Leads Chauds', rules);

      expect(res.success).toBe(true);
      expect(res.data).toEqual(mockResult);
      expect(mockSmartListCreate).toHaveBeenCalledWith({
        data: {
          organizationId: orgId,
          name: 'Leads Chauds',
          rulesJson: rules,
        },
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith('/app/contacts');
    });

    it('returns error when prisma create fails', async () => {
      mockSmartListCreate.mockRejectedValueOnce(new Error('DB connection failed'));

      const rules: SmartListRules = {
        baseGroup: { logicalOperator: 'AND', rules: [] },
      };

      const res = await createSmartList(orgId, 'Test List', rules);

      expect(res.success).toBe(false);
      expect(res.error).toBe('Impossible de sauvegarder la liste.');
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });
  });

  describe('fetchFilteredContacts', () => {
    const sampleContacts = [
      {
        id: 'c_1',
        firstName: 'Amadou',
        lastName: 'Kone',
        email: 'amadou@example.com',
        phone: '+22507000000',
        stage: 'LEAD',
        tags: ['VIP', 'Abidjan'],
        createdAt: new Date('2026-03-01T10:00:00Z'),
      },
      {
        id: 'c_2',
        firstName: null,
        lastName: null,
        email: 'contact@anon.ci',
        phone: null,
        stage: 'PROSPECT',
        tags: [],
        createdAt: new Date('2026-03-02T12:00:00Z'),
      },
    ];

    it('fetches contacts for "all" tab with organization isolation', async () => {
      mockContactFindMany.mockResolvedValueOnce(sampleContacts);

      const res = await fetchFilteredContacts(orgId, 'all');

      expect(res.success).toBe(true);
      expect(res.data).toHaveLength(2);
      expect(res.data?.[0]?.name).toBe('Amadou Kone');
      expect(res.data?.[0]?.created_at).toBe('2026-03-01T10:00:00.000Z');
      expect(res.data?.[1]?.name).toBe('contact@anon.ci');

      expect(mockContactFindMany).toHaveBeenCalledWith({
        where: {
          AND: [{ organizationId: orgId }, {}],
        },
        orderBy: { createdAt: 'desc' },
        select: expect.objectContaining({
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          stage: true,
          tags: true,
          createdAt: true,
        }),
        take: 200,
      });
    });

    it('fetches contacts with dynamic filters from a specific Smart List', async () => {
      const rules: SmartListRules = {
        baseGroup: {
          logicalOperator: 'AND',
          rules: [
            { field: 'contact.stage', operator: 'EQUALS', value: 'LEAD' },
            { field: 'contact.tags', operator: 'CONTAINS', value: 'VIP' },
          ],
        },
      };

      mockSmartListFindUnique.mockResolvedValueOnce({
        id: 'sl_vip',
        organizationId: orgId,
        name: 'VIP Leads',
        rulesJson: rules,
      });

      mockContactFindMany.mockResolvedValueOnce([sampleContacts[0]]);

      const res = await fetchFilteredContacts(orgId, 'sl_vip');

      expect(res.success).toBe(true);
      expect(res.data).toHaveLength(1);
      expect(res.data?.[0]?.name).toBe('Amadou Kone');

      expect(mockContactFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            AND: [
              { organizationId: orgId },
              {
                AND: [{ stage: 'LEAD' }, { tags: { has: 'VIP' } }],
              },
            ],
          },
        }),
      );
    });

    it('supports legacy flat rules structure in rulesJson', async () => {
      const legacyRules = {
        logicalOperator: 'OR',
        rules: [
          { field: 'contact.stage', operator: 'EQUALS', value: 'CUSTOMER' },
          { field: 'contact.stage', operator: 'EQUALS', value: 'LEAD' },
        ],
      };

      mockSmartListFindUnique.mockResolvedValueOnce({
        id: 'sl_legacy',
        organizationId: orgId,
        name: 'Legacy Clients',
        rulesJson: legacyRules,
      });

      mockContactFindMany.mockResolvedValueOnce([]);

      const res = await fetchFilteredContacts(orgId, 'sl_legacy');

      expect(res.success).toBe(true);
      expect(mockContactFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            AND: [
              { organizationId: orgId },
              {
                OR: [{ stage: 'CUSTOMER' }, { stage: 'LEAD' }],
              },
            ],
          },
        }),
      );
    });

    it('enforces multi-tenant security: rejects access if smart list belongs to another organization', async () => {
      mockSmartListFindUnique.mockResolvedValueOnce({
        id: 'sl_foreign',
        organizationId: otherOrgId,
        name: 'Competitor Leads',
        rulesJson: { baseGroup: { logicalOperator: 'AND', rules: [] } },
      });

      const res = await fetchFilteredContacts(orgId, 'sl_foreign');

      expect(res.success).toBe(false);
      expect(res.error).toBe('Smart List introuvable ou accès non autorisé.');
      expect(mockContactFindMany).not.toHaveBeenCalled();
    });

    it('rejects if smart list is not found', async () => {
      mockSmartListFindUnique.mockResolvedValueOnce(null);

      const res = await fetchFilteredContacts(orgId, 'sl_unknown');

      expect(res.success).toBe(false);
      expect(res.error).toBe('Smart List introuvable ou accès non autorisé.');
      expect(mockContactFindMany).not.toHaveBeenCalled();
    });
  });

  describe('updateSmartList', () => {
    it('updates name and rules and revalidates cache', async () => {
      mockSmartListFindUnique.mockResolvedValueOnce({
        id: 'sl_update_1',
        organizationId: orgId,
        name: 'Ancien Nom',
      });

      const newRules: SmartListRules = {
        baseGroup: {
          logicalOperator: 'AND',
          rules: [{ field: 'contact.tags', operator: 'CONTAINS', value: 'VIP' }],
        },
      };

      mockSmartListUpdate.mockResolvedValueOnce({
        id: 'sl_update_1',
        organizationId: orgId,
        name: 'Nouveau Nom',
        rulesJson: newRules,
      });

      const res = await updateSmartList(orgId, 'sl_update_1', 'Nouveau Nom', newRules);

      expect(res.success).toBe(true);
      expect(mockSmartListUpdate).toHaveBeenCalledWith({
        where: { id: 'sl_update_1' },
        data: {
          name: 'Nouveau Nom',
          rulesJson: newRules,
        },
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith('/app/contacts');
    });

    it('rejects update if list belongs to another organization', async () => {
      mockSmartListFindUnique.mockResolvedValueOnce({
        id: 'sl_update_other',
        organizationId: otherOrgId,
      });

      const res = await updateSmartList(orgId, 'sl_update_other', 'Hacked');

      expect(res.success).toBe(false);
      expect(res.error).toBe('Smart List introuvable ou accès non autorisé.');
      expect(mockSmartListUpdate).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });
  });

  describe('deleteSmartList', () => {
    it('deletes an existing smart list and revalidates path', async () => {
      mockSmartListFindUnique.mockResolvedValueOnce({
        id: 'sl_del_1',
        organizationId: orgId,
      });
      mockSmartListDelete.mockResolvedValueOnce({ id: 'sl_del_1' });

      const res = await deleteSmartList(orgId, 'sl_del_1');

      expect(res.success).toBe(true);
      expect(mockSmartListDelete).toHaveBeenCalledWith({ where: { id: 'sl_del_1' } });
      expect(mockRevalidatePath).toHaveBeenCalledWith('/app/contacts');
    });

    it('rejects delete if list belongs to another organization', async () => {
      mockSmartListFindUnique.mockResolvedValueOnce({
        id: 'sl_del_other',
        organizationId: otherOrgId,
      });

      const res = await deleteSmartList(orgId, 'sl_del_other');

      expect(res.success).toBe(false);
      expect(res.error).toBe('Smart List introuvable ou accès non autorisé.');
      expect(mockSmartListDelete).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });
  });
});
