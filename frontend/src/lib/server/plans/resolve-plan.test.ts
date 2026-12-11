/**
 * Palier effectif d'une organisation et quota de sous-comptes.
 * Prouve que les droits accordés à la souscription suivent la matrice
 * d'entitlements, y compris pour un sous-compte (hérite de l'agence).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const orgFindUnique = vi.fn();
const orgFindFirst = vi.fn();
const orgCount = vi.fn();
const agencyFindUnique = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    organization: {
      findUnique: (...a: unknown[]) => orgFindUnique(...a),
      findFirst: (...a: unknown[]) => orgFindFirst(...a),
      count: (...a: unknown[]) => orgCount(...a),
    },
    agency: { findUnique: (...a: unknown[]) => agencyFindUnique(...a) },
  },
}));

import {
  PlanLimitError,
  assertAgencySubAccountSlot,
  assertSubAccountSlot,
  resolveAgencyPlan,
  resolveOrganizationPlan,
} from './resolve-plan';

function org(over: Record<string, unknown> = {}) {
  return {
    id: 'org_1',
    plan: 'STARTER',
    kind: 'PRIMARY',
    parentOrganizationId: null,
    agencyId: null,
    agencySubscription: null,
    ...over,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('resolveOrganizationPlan', () => {
  it('lit Organization.plan', async () => {
    orgFindUnique.mockResolvedValueOnce(org({ plan: 'GROWTH' }));
    expect(await resolveOrganizationPlan('org_1')).toBe('growth');
  });

  it('un abonnement Stripe actif l’emporte sur une colonne pas encore synchronisée', async () => {
    orgFindUnique.mockResolvedValueOnce(
      org({ agencySubscription: { plan: 'AGENCY_UNLIMITED', status: 'ACTIVE' } }),
    );
    expect(await resolveOrganizationPlan('org_1')).toBe('agency');
  });

  it('un abonnement résilié ne donne plus de droits', async () => {
    orgFindUnique.mockResolvedValueOnce(
      org({ agencySubscription: { plan: 'AGENCY_GROWTH', status: 'CANCELLED' } }),
    );
    expect(await resolveOrganizationPlan('org_1')).toBe('starter');
  });

  it('un sous-compte hérite du palier de son organisation parente', async () => {
    orgFindUnique
      .mockResolvedValueOnce(org({ id: 'sub_1', kind: 'SUB_ACCOUNT', parentOrganizationId: 'hq' }))
      .mockResolvedValueOnce(org({ id: 'hq', plan: 'GROWTH' }));
    expect(await resolveOrganizationPlan('sub_1')).toBe('growth');
  });

  it('un sous-compte d’agence hérite de l’organisation principale de l’agence', async () => {
    orgFindUnique.mockResolvedValueOnce(
      org({ id: 'sub_2', kind: 'SUB_ACCOUNT', agencyId: 'agency_1' }),
    );
    orgFindFirst.mockResolvedValueOnce(org({ id: 'hq', plan: 'AGENCY', agencyId: 'agency_1' }));
    expect(await resolveOrganizationPlan('sub_2')).toBe('agency');
  });

  it('renvoie null pour une organisation inconnue', async () => {
    orgFindUnique.mockResolvedValueOnce(null);
    expect(await resolveOrganizationPlan('nope')).toBeNull();
  });
});

describe('quota de sous-comptes', () => {
  it('Starter : refuse le 4e sous-compte avec PLAN_REQUIRED → growth', async () => {
    await expect(
      assertSubAccountSlot({ plan: 'starter', currentCount: 2 }),
    ).resolves.toBeUndefined();
    const err = await assertSubAccountSlot({ plan: 'starter', currentCount: 3 }).catch((e) => e);
    expect(err).toBeInstanceOf(PlanLimitError);
    expect(err.toJSON()).toEqual({
      error: 'PLAN_REQUIRED',
      capability: 'CAN_UNLIMITED_SUBACCOUNTS',
      currentPlan: 'starter',
      requiredPlan: 'growth',
      reason: 'SUBACCOUNT_LIMIT_REACHED',
      limit: 3,
    });
  });

  it('Growth et Scale : pas de plafond', async () => {
    await expect(
      assertSubAccountSlot({ plan: 'growth', currentCount: 500 }),
    ).resolves.toBeUndefined();
    await expect(
      assertSubAccountSlot({ plan: 'agency', currentCount: 500 }),
    ).resolves.toBeUndefined();
  });

  it('compte les sous-comptes de l’agence et applique son palier', async () => {
    orgFindFirst.mockResolvedValueOnce(org({ id: 'hq', plan: 'STARTER', agencyId: 'agency_1' }));
    orgCount.mockResolvedValueOnce(3);
    await expect(assertAgencySubAccountSlot('agency_1')).rejects.toBeInstanceOf(PlanLimitError);
    expect(orgCount).toHaveBeenCalledWith({ where: { agencyId: 'agency_1', kind: 'SUB_ACCOUNT' } });
  });

  it('agence sans organisation rattachée : retombe sur l’organisation du propriétaire', async () => {
    orgFindFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(org({ id: 'owner_org', plan: 'GROWTH' }));
    agencyFindUnique.mockResolvedValueOnce({ ownerId: 'usr_1' });
    expect(await resolveAgencyPlan('agency_1')).toBe('growth');
  });
});
