import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextResponse } from 'next/server';

const mockRequireAuth = vi.fn();
const mockUserHasOrgAccess = vi.fn();
const mockResolveUserOrganization = vi.fn();

vi.mock('@/lib/server/middleware', () => ({
  requireAuth: (...args: unknown[]) => mockRequireAuth(...args),
}));

vi.mock('@/app/api/syncrolum/_helpers', () => ({
  userHasOrgAccess: (...args: unknown[]) => mockUserHasOrgAccess(...args),
  resolveUserOrganization: (...args: unknown[]) => mockResolveUserOrganization(...args),
}));

import { requireActionOrg, TenantAccessError } from '../action-org';

describe('requireActionOrg (Server Actions)', () => {
  beforeEach(() => {
    mockRequireAuth.mockReset();
    mockUserHasOrgAccess.mockReset();
    mockResolveUserOrganization.mockReset();
  });

  it('refuse un appel sans session (UNAUTHENTICATED)', async () => {
    mockRequireAuth.mockResolvedValueOnce(
      NextResponse.json({ error: 'Missing token' }, { status: 401 }),
    );
    await expect(requireActionOrg('org_a')).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(mockUserHasOrgAccess).not.toHaveBeenCalled();
  });

  it("refuse l'organisation d'un autre locataire (FORBIDDEN)", async () => {
    mockRequireAuth.mockResolvedValueOnce({ user: { sub: 'user_a', email: 'a@a.test' } });
    mockUserHasOrgAccess.mockResolvedValueOnce(false);

    const err = await requireActionOrg('org_victime').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(TenantAccessError);
    expect((err as TenantAccessError).code).toBe('FORBIDDEN');
    expect(mockUserHasOrgAccess).toHaveBeenCalledWith('user_a', 'org_victime');
  });

  it("renvoie l'organisation demandée quand l'accès est vérifié", async () => {
    mockRequireAuth.mockResolvedValueOnce({ user: { sub: 'user_a', email: 'a@a.test' } });
    mockUserHasOrgAccess.mockResolvedValueOnce(true);

    await expect(requireActionOrg(' org_a ')).resolves.toEqual({
      userId: 'user_a',
      organizationId: 'org_a',
    });
  });

  it("sans identifiant, résout l'organisation depuis la session", async () => {
    mockRequireAuth.mockResolvedValueOnce({ user: { sub: 'user_a', email: 'a@a.test' } });
    mockResolveUserOrganization.mockResolvedValueOnce('org_session');

    await expect(requireActionOrg(undefined)).resolves.toEqual({
      userId: 'user_a',
      organizationId: 'org_session',
    });
    expect(mockUserHasOrgAccess).not.toHaveBeenCalled();
  });

  it('sans identifiant ni organisation : NO_ORGANIZATION', async () => {
    mockRequireAuth.mockResolvedValueOnce({ user: { sub: 'user_a', email: 'a@a.test' } });
    mockResolveUserOrganization.mockResolvedValueOnce(null);

    await expect(requireActionOrg('')).rejects.toMatchObject({ code: 'NO_ORGANIZATION' });
  });
});
