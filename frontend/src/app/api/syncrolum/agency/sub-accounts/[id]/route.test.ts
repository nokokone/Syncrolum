/**
 * PATCH d'un sous-compte : activer la refacturation demande le plan
 * Scale / SaaS Pro, comme les routes reselling et saas-plans.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireAgencyAccess = vi.fn();
const mockRequireAgencyCapability = vi.fn();
const mockUpdate = vi.fn();

vi.mock('@/lib/server/agency/auth', () => ({
  requireAgencyAccess: (...a: unknown[]) => mockRequireAgencyAccess(...a),
}));
vi.mock('@/lib/server/middleware/require-capability', () => ({
  requireAgencyCapability: (...a: unknown[]) => mockRequireAgencyCapability(...a),
}));
vi.mock('@/lib/server/agency/service', () => ({
  getAgencySubAccountDetail: vi.fn(),
  updateAgencySubAccount: (...a: unknown[]) => mockUpdate(...a),
  performSubAccountAction: vi.fn(),
}));

import { PATCH } from './route';

function patch(body: unknown) {
  return PATCH(
    new NextRequest('http://localhost/api/syncrolum/agency/sub-accounts/sub_1', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: 'sub_1' }) },
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockRequireAgencyAccess.mockResolvedValue({ userId: 'usr_1', agencyId: 'agency_1' });
  mockUpdate.mockResolvedValue({ id: 'sub_1' });
});

describe('PATCH /api/syncrolum/agency/sub-accounts/[id]', () => {
  it('refuse d’activer la refacturation sans le plan requis', async () => {
    mockRequireAgencyCapability.mockResolvedValueOnce(
      NextResponse.json({ error: 'PLAN_REQUIRED' }, { status: 403 }),
    );
    const res = await patch({ rebillingEnabled: true });
    expect(res.status).toBe(403);
    expect(mockRequireAgencyCapability).toHaveBeenCalledWith('agency_1', 'CAN_REBILL_SUBACCOUNTS');
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('active la refacturation avec le plan Scale / SaaS Pro', async () => {
    mockRequireAgencyCapability.mockResolvedValueOnce({ agencyId: 'agency_1', planSlug: 'agency' });
    const res = await patch({ rebillingEnabled: true });
    expect(res.status).toBe(200);
    expect(mockUpdate).toHaveBeenCalled();
  });

  it('désactiver la refacturation ou modifier autre chose ne demande pas de plan', async () => {
    const res = await patch({ rebillingEnabled: false, city: 'Dakar' });
    expect(res.status).toBe(200);
    expect(mockRequireAgencyCapability).not.toHaveBeenCalled();
  });
});
