import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockContactFindMany = vi.fn();
const mockContactFindFirst = vi.fn();
const mockContactCount = vi.fn();
const mockContactUpdate = vi.fn();

vi.mock('../../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) => {
    return NextResponse.json({ error: code, message }, { status });
  },
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    contact: {
      findMany: (...args: unknown[]) => mockContactFindMany(...args),
      findFirst: (...args: unknown[]) => mockContactFindFirst(...args),
      count: (...args: unknown[]) => mockContactCount(...args),
      update: (...args: unknown[]) => mockContactUpdate(...args),
    },
  },
}));

describe('CRM Network & MLM Sponsorship API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/syncrolum/crm/network returns members and team KPIs', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'usr_1',
      organizationId: 'org_abidjan',
    });

    mockContactFindMany.mockResolvedValueOnce([
      {
        id: 'cnt_1',
        firstName: 'Amadou',
        lastName: 'Kouassi',
        email: 'amadou@test.ci',
        phone: '+22501020304',
        mlmRole: 'LEADER',
        sponsorId: null,
        stage: 'CUSTOMER',
        createdAt: new Date('2026-11-20T00:00:00Z'),
        updatedAt: new Date('2026-11-20T00:00:00Z'),
        sponsor: null,
        _count: {
          downline: 5,
          lessonProgress: 3,
        },
      },
    ]);

    mockContactCount.mockResolvedValueOnce(1); // totalTeam
    mockContactCount.mockResolvedValueOnce(0); // activeCount
    mockContactCount.mockResolvedValueOnce(1); // leaderCount
    mockContactCount.mockResolvedValueOnce(0); // prospectCount

    const { GET } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/crm/network');
    const res = await GET(req);

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.members).toHaveLength(1);
    expect(data.members[0].displayName).toBe('Amadou Kouassi');
    expect(data.members[0].directReferralsCount).toBe(5);
    expect(data.kpis.leaderCount).toBe(1);
  });

  it('PATCH rejects self-sponsorship with 422 CANNOT_SPONSOR_SELF', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'usr_1',
      organizationId: 'org_abidjan',
    });

    mockContactFindFirst.mockResolvedValueOnce({
      id: 'cnt_same',
      organizationId: 'org_abidjan',
    });

    const { PATCH } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/crm/network', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contactId: 'cnt_same',
        sponsorId: 'cnt_same',
      }),
    });

    const res = await PATCH(req);
    expect(res.status).toBe(422);
    const data = await res.json();
    expect(data.error).toBe('CANNOT_SPONSOR_SELF');
  });

  it('PATCH rejects sponsor not belonging to same organization with 404 SPONSOR_NOT_FOUND', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'usr_1',
      organizationId: 'org_abidjan',
    });

    // Contact found
    mockContactFindFirst.mockResolvedValueOnce({
      id: 'cnt_target',
      organizationId: 'org_abidjan',
    });
    // Sponsor not found in org
    mockContactFindFirst.mockResolvedValueOnce(null);

    const { PATCH } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/crm/network', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contactId: 'cnt_target',
        sponsorId: 'cnt_external',
      }),
    });

    const res = await PATCH(req);
    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data.error).toBe('SPONSOR_NOT_FOUND');
  });

  it('PATCH rejects cycle when proposed sponsor is already a descendant with 422 CYCLE_DETECTED', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'usr_1',
      organizationId: 'org_abidjan',
    });

    // Contact: A
    mockContactFindFirst.mockResolvedValueOnce({
      id: 'A',
      organizationId: 'org_abidjan',
    });
    // Sponsor: B
    mockContactFindFirst.mockResolvedValueOnce({
      id: 'B',
      organizationId: 'org_abidjan',
    });

    // wouldCreateCycle: check ancestor chain of B
    // B's sponsor is A -> Cycle!
    mockContactFindFirst.mockResolvedValueOnce({
      id: 'B',
      sponsorId: 'A',
    });

    const { PATCH } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/crm/network', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contactId: 'A',
        sponsorId: 'B',
      }),
    });

    const res = await PATCH(req);
    expect(res.status).toBe(422);
    const data = await res.json();
    expect(data.error).toBe('CYCLE_DETECTED');
  });

  it('PATCH updates mlmRole and sponsorId successfully', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'usr_1',
      organizationId: 'org_abidjan',
    });

    // Contact: C
    mockContactFindFirst.mockResolvedValueOnce({
      id: 'C',
      organizationId: 'org_abidjan',
    });
    // Sponsor: L (Leader)
    mockContactFindFirst.mockResolvedValueOnce({
      id: 'L',
      organizationId: 'org_abidjan',
    });
    // L has no sponsor
    mockContactFindFirst.mockResolvedValueOnce({
      id: 'L',
      sponsorId: null,
    });

    mockContactUpdate.mockResolvedValueOnce({
      id: 'C',
      firstName: 'Fatou',
      lastName: 'Diallo',
      email: 'fatou@test.ci',
      phone: '+22507080910',
      mlmRole: 'ACTIF',
      sponsorId: 'L',
      sponsor: {
        id: 'L',
        firstName: 'Leader',
        lastName: 'Principal',
        email: 'leader@test.ci',
      },
    });

    const { PATCH } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/crm/network', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contactId: 'C',
        mlmRole: 'ACTIF',
        sponsorId: 'L',
      }),
    });

    const res = await PATCH(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.contact.mlmRole).toBe('ACTIF');
    expect(data.contact.sponsorId).toBe('L');
  });
});
