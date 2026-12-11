/**
 * Contrôles de plan des routes : 403 PLAN_REQUIRED tant que le palier
 * (héritage compris) ne couvre pas la capacité demandée.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextResponse } from 'next/server';

const resolveOrganizationPlan = vi.fn();
const resolveAgencyPlan = vi.fn();

vi.mock('@/lib/server/prisma', () => ({ prisma: {} }));
vi.mock('@/lib/server/plans/resolve-plan', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/server/plans/resolve-plan')>();
  return {
    ...actual,
    resolveOrganizationPlan: (...a: unknown[]) => resolveOrganizationPlan(...a),
    resolveAgencyPlan: (...a: unknown[]) => resolveAgencyPlan(...a),
  };
});

import {
  planLimitErrorResponse,
  requireAgencyCapability,
  requireOrgCapability,
} from './require-capability';
import { PlanLimitError } from '@/lib/server/plans/resolve-plan';

beforeEach(() => vi.clearAllMocks());

describe('requireOrgCapability', () => {
  it('Starter : domaines personnalisés refusés, Growth requis', async () => {
    resolveOrganizationPlan.mockResolvedValueOnce('starter');
    const res = await requireOrgCapability('org_1', 'CAN_CUSTOM_DOMAIN');
    expect(res).toBeInstanceOf(NextResponse);
    const r = res as NextResponse;
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({
      error: 'PLAN_REQUIRED',
      capability: 'CAN_CUSTOM_DOMAIN',
      currentPlan: 'starter',
      requiredPlan: 'growth',
    });
  });

  it('Growth : accès API accordé', async () => {
    resolveOrganizationPlan.mockResolvedValueOnce('growth');
    expect(await requireOrgCapability('org_1', 'CAN_USE_API')).toEqual({
      organizationId: 'org_1',
      planSlug: 'growth',
    });
  });

  it('Scale : hérite des domaines personnalisés de Growth', async () => {
    resolveOrganizationPlan.mockResolvedValueOnce('agency');
    expect(await requireOrgCapability('org_1', 'CAN_CUSTOM_DOMAIN')).toEqual({
      organizationId: 'org_1',
      planSlug: 'agency',
    });
  });
});

describe('requireAgencyCapability', () => {
  it('Growth : refacturation refusée, Scale requis', async () => {
    resolveAgencyPlan.mockResolvedValueOnce('growth');
    const res = (await requireAgencyCapability(
      'agency_1',
      'CAN_REBILL_SUBACCOUNTS',
    )) as NextResponse;
    expect(res.status).toBe(403);
    expect((await res.json()).requiredPlan).toBe('agency');
  });

  it('Scale : refacturation accordée', async () => {
    resolveAgencyPlan.mockResolvedValueOnce('agency');
    expect(await requireAgencyCapability('agency_1', 'CAN_REBILL_SUBACCOUNTS')).toEqual({
      agencyId: 'agency_1',
      planSlug: 'agency',
    });
  });
});

describe('planLimitErrorResponse', () => {
  it('traduit une PlanLimitError en 403 et ignore les autres erreurs', async () => {
    const res = planLimitErrorResponse(
      new PlanLimitError('CAN_UNLIMITED_SUBACCOUNTS', 'starter', 'SUBACCOUNT_LIMIT_REACHED', 3),
    );
    expect(res?.status).toBe(403);
    expect(planLimitErrorResponse(new Error('boom'))).toBeNull();
  });
});
