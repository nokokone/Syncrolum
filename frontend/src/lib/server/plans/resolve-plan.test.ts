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
const agencyFindFirst = vi.fn();
const txExecuteRaw = vi.fn();
const txCount = vi.fn();
const txCreate = vi.fn();
const tx = {
  $executeRawUnsafe: (...a: unknown[]) => txExecuteRaw(...a),
  organization: {
    count: (...a: unknown[]) => txCount(...a),
    create: (...a: unknown[]) => txCreate(...a),
  },
};

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    organization: {
      findUnique: (...a: unknown[]) => orgFindUnique(...a),
      findFirst: (...a: unknown[]) => orgFindFirst(...a),
      count: (...a: unknown[]) => orgCount(...a),
    },
    agency: {
      findUnique: (...a: unknown[]) => agencyFindUnique(...a),
      findFirst: (...a: unknown[]) => agencyFindFirst(...a),
    },
    $transaction: (fn: (t: typeof tx) => unknown) => fn(tx),
  },
}));

import {
  PlanLimitError,
  assertSubAccountSlot,
  resolveAgencyPlan,
  resolveOrganizationPlan,
  withAgencySubAccountSlot,
  withParentSubAccountSlot,
} from './resolve-plan';

function org(over: Record<string, unknown> = {}) {
  return {
    id: 'org_1',
    ownerId: 'usr_1',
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

  it('agence Starter à 3 : refuse la création, sous verrou, sans rien créer', async () => {
    orgFindFirst.mockResolvedValueOnce(org({ id: 'hq', plan: 'STARTER', agencyId: 'agency_1' }));
    agencyFindUnique.mockResolvedValueOnce({ ownerId: 'usr_1' });
    txCount.mockResolvedValueOnce(3);
    await expect(
      withAgencySubAccountSlot('agency_1', (t) => t.organization.create({ data: {} } as never)),
    ).rejects.toBeInstanceOf(PlanLimitError);
    expect(txExecuteRaw).toHaveBeenCalledWith(
      'SELECT pg_advisory_xact_lock(hashtext($1))',
      'subaccount-quota:usr_1',
    );
    // Les deux rattachements (agence et organisation parente) sont comptés ensemble.
    expect(txCount).toHaveBeenCalledWith({
      where: {
        kind: 'SUB_ACCOUNT',
        OR: [{ parentOrganizationId: 'hq' }, { agencyId: 'agency_1' }],
      },
    });
    expect(txCreate).not.toHaveBeenCalled();
  });

  it('agence Starter à 2 : crée le sous-compte dans la transaction verrouillée', async () => {
    orgFindFirst.mockResolvedValueOnce(org({ id: 'hq', plan: 'STARTER', agencyId: 'agency_1' }));
    agencyFindUnique.mockResolvedValueOnce({ ownerId: 'usr_1' });
    txCount.mockResolvedValueOnce(2);
    txCreate.mockResolvedValueOnce({ id: 'sub_new' });
    await expect(
      withAgencySubAccountSlot('agency_1', (t) => t.organization.create({ data: {} } as never)),
    ).resolves.toEqual({ id: 'sub_new' });
  });

  it('route parente : même verrou et même comptage que la route agence', async () => {
    orgFindUnique.mockResolvedValueOnce(org({ id: 'hq', plan: 'STARTER' }));
    agencyFindFirst.mockResolvedValueOnce({ id: 'agency_1' });
    txCount.mockResolvedValueOnce(3);
    await expect(
      withParentSubAccountSlot('hq', (t) => t.organization.create({ data: {} } as never)),
    ).rejects.toBeInstanceOf(PlanLimitError);
    expect(txExecuteRaw).toHaveBeenCalledWith(
      'SELECT pg_advisory_xact_lock(hashtext($1))',
      'subaccount-quota:usr_1',
    );
    expect(txCount).toHaveBeenCalledWith({
      where: {
        kind: 'SUB_ACCOUNT',
        OR: [{ parentOrganizationId: 'hq' }, { agencyId: 'agency_1' }],
      },
    });
  });

  it('Growth : pas de plafond même avec beaucoup de sous-comptes', async () => {
    orgFindUnique.mockResolvedValueOnce(org({ id: 'hq', plan: 'GROWTH' }));
    agencyFindFirst.mockResolvedValueOnce(null);
    txCount.mockResolvedValueOnce(250);
    txCreate.mockResolvedValueOnce({ id: 'sub_251' });
    await expect(
      withParentSubAccountSlot('hq', (t) => t.organization.create({ data: {} } as never)),
    ).resolves.toEqual({ id: 'sub_251' });
  });

  it('agence sans organisation rattachée : retombe sur l’organisation du propriétaire', async () => {
    orgFindFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(org({ id: 'owner_org', plan: 'GROWTH' }));
    agencyFindUnique.mockResolvedValueOnce({ ownerId: 'usr_1' });
    expect(await resolveAgencyPlan('agency_1')).toBe('growth');
  });
});
