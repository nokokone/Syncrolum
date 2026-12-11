import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

vi.mock('server-only', () => ({}));

const mockFindManySnippets = vi.fn();
const mockFindManyTimers = vi.fn();
const mockFindManyCampaigns = vi.fn();
const mockRequireUserAndOrg = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    marketingSnippet: {
      findMany: (...args: unknown[]) => mockFindManySnippets(...args),
    },
    marketingCountdownTimer: {
      findMany: (...args: unknown[]) => mockFindManyTimers(...args),
    },
    marketingAffiliateCampaign: {
      findMany: (...args: unknown[]) => mockFindManyCampaigns(...args),
    },
  },
}));

vi.mock('@/app/api/syncrolum/_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
}));

import { GET as getSnippets } from '@/app/api/syncrolum/marketing/snippets/route';
import { GET as getTimers } from '@/app/api/syncrolum/marketing/countdown-timers/route';
import { GET as getCampaigns } from '@/app/api/syncrolum/marketing/affiliates/campaigns/route';

describe('Marketing Multi-Tenant Isolation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('enforces organization isolation for snippets query', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_org_a',
      organizationId: 'org_alpha',
    });
    mockFindManySnippets.mockResolvedValueOnce([]);

    const req = new NextRequest('http://localhost:3000/api/syncrolum/marketing/snippets');
    await getSnippets(req);

    expect(mockFindManySnippets).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          organizationId: 'org_alpha',
        }),
      }),
    );
  });

  it('enforces organization isolation for countdown timers query', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_org_b',
      organizationId: 'org_beta',
    });
    mockFindManyTimers.mockResolvedValueOnce([]);

    const req = new NextRequest('http://localhost:3000/api/syncrolum/marketing/countdown-timers');
    await getTimers(req);

    expect(mockFindManyTimers).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          organizationId: 'org_beta',
        }),
      }),
    );
  });

  it('enforces organization isolation for affiliate campaigns query', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_org_c',
      organizationId: 'org_gamma',
    });
    mockFindManyCampaigns.mockResolvedValueOnce([]);

    const req = new NextRequest(
      'http://localhost:3000/api/syncrolum/marketing/affiliates/campaigns',
    );
    await getCampaigns(req);

    expect(mockFindManyCampaigns).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          organizationId: 'org_gamma',
        }),
      }),
    );
  });

  it('blocks unauthenticated requests with 401 response', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce(
      NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 }),
    );

    const req = new NextRequest('http://localhost:3000/api/syncrolum/marketing/snippets');
    const res = await getSnippets(req);

    expect(res.status).toBe(401);
    expect(mockFindManySnippets).not.toHaveBeenCalled();
  });
});
