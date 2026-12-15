import { describe, it, expect, beforeEach, vi } from 'vitest';

const m = {
  orgFindFirst: vi.fn(),
  orgFindMany: vi.fn(),
  snapFindFirst: vi.fn(),
  snapCreate: vi.fn(),
  deploymentCreate: vi.fn(),
  deploymentUpdate: vi.fn(),
  planUpdateMany: vi.fn(),
  planDeleteMany: vi.fn(),
  planFindFirst: vi.fn(),
  agencyUpdate: vi.fn(),
  empty: vi.fn(),
};

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    organization: {
      findFirst: (...a: unknown[]) => m.orgFindFirst(...a),
      findMany: (...a: unknown[]) => m.orgFindMany(...a),
    },
    accountSnapshot: {
      findFirst: (...a: unknown[]) => m.snapFindFirst(...a),
      create: (...a: unknown[]) => m.snapCreate(...a),
    },
    snapshotDeployment: {
      create: (...a: unknown[]) => m.deploymentCreate(...a),
      update: (...a: unknown[]) => m.deploymentUpdate(...a),
    },
    saasPlan: {
      updateMany: (...a: unknown[]) => m.planUpdateMany(...a),
      deleteMany: (...a: unknown[]) => m.planDeleteMany(...a),
      findFirst: (...a: unknown[]) => m.planFindFirst(...a),
    },
    agency: { update: (...a: unknown[]) => m.agencyUpdate(...a) },
    pipeline: { findMany: (...a: unknown[]) => m.empty(...a) },
    form: { findMany: (...a: unknown[]) => m.empty(...a) },
    customField: { findMany: (...a: unknown[]) => m.empty(...a) },
    triggerLink: { findMany: (...a: unknown[]) => m.empty(...a) },
    snippet: { findMany: (...a: unknown[]) => m.empty(...a) },
  },
}));

vi.mock('@/lib/server/plans/resolve-plan', () => ({
  withAgencySubAccountSlot: vi.fn(),
}));

import {
  captureAccountSnapshot,
  deploySnapshotToSubAccounts,
  updateSaasPlan,
  deleteSaasPlan,
  pickAgencySettings,
  updateAgencySettings,
} from '../service';

describe('Agence : isolation entre agences', () => {
  beforeEach(() => {
    Object.values(m).forEach((fn) => fn.mockReset());
    m.empty.mockResolvedValue([]);
  });

  describe('captureAccountSnapshot', () => {
    it("refuse de capturer le compte d'une autre agence", async () => {
      m.orgFindFirst.mockResolvedValueOnce(null);
      await expect(
        captureAccountSnapshot('agency_a', 'org_agence_b', { name: 'Vol' }),
      ).rejects.toThrow('Compte source introuvable dans votre agence.');
      expect(m.orgFindFirst).toHaveBeenCalledWith({
        where: { id: 'org_agence_b', agencyId: 'agency_a' },
        select: { id: true },
      });
      expect(m.empty).not.toHaveBeenCalled();
      expect(m.snapCreate).not.toHaveBeenCalled();
    });
  });

  describe('deploySnapshotToSubAccounts', () => {
    it("ne charge que les snapshots de l'agence ou les modèles publics", async () => {
      m.snapFindFirst.mockResolvedValueOnce(null);
      await expect(
        deploySnapshotToSubAccounts('agency_a', 'snap_b', ['org_a1'], ['all']),
      ).rejects.toThrow('Snapshot introuvable');
      expect(m.snapFindFirst).toHaveBeenCalledWith({
        where: { id: 'snap_b', OR: [{ agencyId: 'agency_a' }, { category: 'TEMPLATE' }] },
      });
    });

    it("refuse de déployer vers un compte d'une autre agence", async () => {
      m.snapFindFirst.mockResolvedValueOnce({ id: 'snap_a', assetsPayload: {} });
      m.orgFindMany.mockResolvedValueOnce([{ id: 'org_a1' }]);
      await expect(
        deploySnapshotToSubAccounts('agency_a', 'snap_a', ['org_a1', 'org_victime'], ['all']),
      ).rejects.toThrow('ne font pas partie de votre agence');
      expect(m.orgFindMany).toHaveBeenCalledWith({
        where: { id: { in: ['org_a1', 'org_victime'] }, agencyId: 'agency_a' },
        select: { id: true },
      });
      expect(m.deploymentCreate).not.toHaveBeenCalled();
    });
  });

  describe('offres SaaS', () => {
    it("ne modifie que l'offre de sa propre agence", async () => {
      m.planUpdateMany.mockResolvedValueOnce({ count: 0 });
      await expect(updateSaasPlan('agency_a', 'plan_b', { monthlyPriceCents: 0 })).rejects.toThrow(
        'Offre introuvable dans votre agence.',
      );
      expect(m.planUpdateMany).toHaveBeenCalledWith({
        where: { id: 'plan_b', agencyId: 'agency_a' },
        data: { monthlyPriceCents: 0 },
      });
    });

    it("refuse de rattacher le snapshot d'une autre agence", async () => {
      m.snapFindFirst.mockResolvedValueOnce(null);
      await expect(updateSaasPlan('agency_a', 'plan_a', { snapshotId: 'snap_b' })).rejects.toThrow(
        'Snapshot introuvable dans votre agence.',
      );
      expect(m.planUpdateMany).not.toHaveBeenCalled();
    });

    it("ne supprime que l'offre de sa propre agence", async () => {
      m.planDeleteMany.mockResolvedValueOnce({ count: 0 });
      await expect(deleteSaasPlan('agency_a', 'plan_b')).rejects.toThrow(
        'Offre introuvable dans votre agence.',
      );
      expect(m.planDeleteMany).toHaveBeenCalledWith({
        where: { id: 'plan_b', agencyId: 'agency_a' },
      });
    });
  });

  describe('réglages agence (liste blanche)', () => {
    it('ignore ownerId, slug et les relations comme organizations.connect', () => {
      const data = pickAgencySettings({
        name: 'Mon agence',
        logoUrl: null,
        enhancedSecurity: false,
        sessionTimeoutMinutes: 30,
        ownerId: 'user_attaquant',
        slug: 'nouveau-slug',
        organizations: { connect: [{ id: 'org_victime' }] },
        id: 'agency_b',
      });
      expect(data).toEqual({
        name: 'Mon agence',
        logoUrl: null,
        enhancedSecurity: false,
        sessionTimeoutMinutes: 30,
      });
    });

    it("met à jour uniquement l'agence de l'appelant avec les champs autorisés", async () => {
      m.agencyUpdate.mockResolvedValueOnce({ id: 'agency_a' });
      await updateAgencySettings('agency_a', {
        apiDomain: 'api.exemple.test',
        organizations: { connect: [{ id: 'org_victime' }] },
      });
      expect(m.agencyUpdate).toHaveBeenCalledWith({
        where: { id: 'agency_a' },
        data: { apiDomain: 'api.exemple.test' },
      });
    });
  });
});
