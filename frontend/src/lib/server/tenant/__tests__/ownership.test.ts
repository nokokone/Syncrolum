import { describe, it, expect, beforeEach, vi } from 'vitest';

const calls: Array<{ model: string; args: { where: Record<string, unknown> } }> = [];
const owned = new Set<string>();

function finder(model: string) {
  return (args: { where: Record<string, unknown> }) => {
    calls.push({ model, args });
    const id = String(args.where.id);
    return Promise.resolve(owned.has(`${model}:${id}`) ? { id } : null);
  };
}

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    contact: { findFirst: finder('contact') },
    pipeline: { findFirst: finder('pipeline') },
    pipelineStage: { findFirst: finder('pipelineStage') },
    calendar: { findFirst: finder('calendar') },
    invoice: { findFirst: finder('invoice') },
    course: { findFirst: finder('course') },
    organization: { findFirst: finder('organization') },
  },
}));

import { findForeignRef, isUserInOrganization } from '../ownership';

describe('findForeignRef (identifiants envoyés par le client)', () => {
  beforeEach(() => {
    calls.length = 0;
    owned.clear();
  });

  it('ignore les valeurs vides', async () => {
    await expect(
      findForeignRef('org_a', { contactId: null, pipelineId: undefined, userId: '' }),
    ).resolves.toBeNull();
    expect(calls).toHaveLength(0);
  });

  it("filtre toujours par l'organisation résolue côté serveur", async () => {
    owned.add('contact:c1');
    owned.add('invoice:inv1');
    await expect(
      findForeignRef('org_a', { contactId: 'c1', invoiceId: 'inv1' }),
    ).resolves.toBeNull();
    expect(calls.map((c) => c.args.where)).toEqual([
      { id: 'c1', organizationId: 'org_a' },
      { id: 'inv1', organizationId: 'org_a' },
    ]);
  });

  it("signale le premier identifiant qui n'appartient pas à l'organisation", async () => {
    owned.add('contact:c1');
    await expect(
      findForeignRef('org_a', { contactId: 'c1', invoiceId: 'inv_autre_org' }),
    ).resolves.toBe('invoiceId');
  });

  it('vérifie que l’étape appartient au pipeline (et le pipeline à l’organisation)', async () => {
    await expect(findForeignRef('org_a', { pipelineId: 'p1', stageId: 's_autre' })).resolves.toBe(
      'pipelineId',
    );

    owned.add('pipeline:p1');
    await expect(findForeignRef('org_a', { pipelineId: 'p1', stageId: 's_autre' })).resolves.toBe(
      'stageId',
    );
    const stageCall = calls.find((c) => c.model === 'pipelineStage');
    expect(stageCall?.args.where).toEqual({
      id: 's_autre',
      pipeline: { id: 'p1', organizationId: 'org_a' },
    });
  });

  it('refuse un utilisateur assigné qui n’est pas membre de l’organisation', async () => {
    await expect(findForeignRef('org_a', { userId: 'u_externe' })).resolves.toBe('userId');
    const orgCall = calls.find((c) => c.model === 'organization');
    expect(orgCall?.args.where).toEqual({
      id: 'org_a',
      OR: [{ ownerId: 'u_externe' }, { members: { some: { userId: 'u_externe' } } }],
    });
  });

  it('accepte un membre de l’organisation', async () => {
    owned.add('organization:org_a');
    await expect(isUserInOrganization('org_a', 'u_membre')).resolves.toBe(true);
  });
});
