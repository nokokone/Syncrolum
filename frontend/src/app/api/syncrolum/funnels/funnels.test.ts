import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockFunnelFindMany = vi.fn();
const mockFunnelFindFirst = vi.fn();
const mockFunnelCreate = vi.fn();
const mockFunnelUpdate = vi.fn();
const mockFunnelDelete = vi.fn();
const mockFunnelStepFindFirst = vi.fn();
const mockFunnelStepUpdate = vi.fn();
const mockFunnelStepFindMany = vi.fn();
const mockFunnelEventFindMany = vi.fn();
const mockFunnelEventGroupBy = vi.fn();
const mockPrismaTransaction = vi.fn();

// Mock helpers for all depths
vi.mock('../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) => {
    return NextResponse.json({ error: code, message }, { status });
  },
}));

vi.mock('../../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) => {
    return NextResponse.json({ error: code, message }, { status });
  },
}));

vi.mock('../../../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) => {
    return NextResponse.json({ error: code, message }, { status });
  },
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    funnel: {
      findMany: (...args: unknown[]) => mockFunnelFindMany(...args),
      findFirst: (...args: unknown[]) => mockFunnelFindFirst(...args),
      create: (...args: unknown[]) => mockFunnelCreate(...args),
      update: (...args: unknown[]) => mockFunnelUpdate(...args),
      delete: (...args: unknown[]) => mockFunnelDelete(...args),
    },
    funnelStep: {
      findFirst: (...args: unknown[]) => mockFunnelStepFindFirst(...args),
      update: (...args: unknown[]) => mockFunnelStepUpdate(...args),
      findMany: (...args: unknown[]) => mockFunnelStepFindMany(...args),
    },
    funnelEvent: {
      findMany: (...args: unknown[]) => mockFunnelEventFindMany(...args),
      groupBy: (...args: unknown[]) => mockFunnelEventGroupBy(...args),
    },
    $transaction: (...args: unknown[]) => mockPrismaTransaction(...args),
  },
}));

describe('Funnel Admin APIs Multi-Tenant Scoping', () => {
  beforeEach(() => {
    mockRequireUserAndOrg.mockReset();
    mockFunnelFindMany.mockReset();
    mockFunnelFindFirst.mockReset();
    mockFunnelCreate.mockReset();
    mockFunnelUpdate.mockReset();
    mockFunnelDelete.mockReset();
    mockFunnelStepFindFirst.mockReset();
    mockFunnelStepUpdate.mockReset();
    mockFunnelStepFindMany.mockReset();
    mockFunnelEventFindMany.mockReset();
    mockFunnelEventGroupBy.mockReset();
    mockPrismaTransaction.mockReset();
  });

  it('GET /api/syncrolum/funnels scopes queries strictly to the caller organizationId and aggregates KPIs', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_abidjan',
      organizationId: 'org_abidjan_mlm',
    });

    mockFunnelFindMany.mockResolvedValueOnce([
      {
        id: 'fn_1',
        name: 'Tunnel Recrutement 48h',
        slug: 'recrutement-48h',
        type: 'UPSELL_DOWNSELL',
        status: 'PUBLISHED',
        createdAt: new Date('2026-11-20T00:00:00Z'),
        updatedAt: new Date('2026-11-20T00:00:00Z'),
        _count: { steps: 5, events: 3 },
      },
    ]);

    mockFunnelEventGroupBy.mockResolvedValueOnce([
      { funnelId: 'fn_1', _sum: { revenueXof: 25000 }, _count: { id: 1 } },
    ]);
    mockFunnelEventGroupBy.mockResolvedValueOnce([{ funnelId: 'fn_1', _count: { id: 2 } }]);

    const { GET } = await import('./route');
    const req = new NextRequest('http://localhost/api/syncrolum/funnels');
    const res = await GET(req);

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.funnels).toHaveLength(1);
    expect(data.funnels[0].name).toBe('Tunnel Recrutement 48h');
    expect(data.funnels[0].totalViews).toBe(2);
    expect(data.funnels[0].totalPurchases).toBe(1);
    expect(data.funnels[0].totalRevenueXof).toBe(25000);
    expect(data.funnels[0].conversionRate).toBe(50);

    expect(mockFunnelFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          organizationId: 'org_abidjan_mlm',
        },
      }),
    );
  });

  it('PATCH /api/syncrolum/funnels/[id]/steps handles declareWinner for A/B testing', async () => {
    const validFunnelId = 'a0000000-0000-4000-8000-000000000001';
    const validStepId = 'b0000000-0000-4000-8000-000000000002';

    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_abidjan',
      organizationId: 'org_abidjan_mlm',
    });

    mockFunnelFindFirst.mockResolvedValueOnce({
      id: validFunnelId,
    });

    mockFunnelStepFindFirst.mockResolvedValueOnce({
      id: validStepId,
      name: 'Page de Capture',
      contentJson: [{ kind: 'hero', title: 'Version A' }],
      variantBJson: [{ kind: 'hero', title: 'Version B Gagnante' }],
      abSplitPercent: 50,
    });

    mockFunnelStepUpdate.mockResolvedValueOnce({
      id: validStepId,
      contentJson: [{ kind: 'hero', title: 'Version B Gagnante' }],
      variantBJson: null,
      abSplitPercent: 0,
      abTestEnabled: false,
    });

    const { PATCH } = await import('./[id]/steps/route');
    const req = new NextRequest(`http://localhost/api/syncrolum/funnels/${validFunnelId}/steps`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stepId: validStepId,
        declareWinner: 'B',
      }),
    });

    const res = await PATCH(req, { params: Promise.resolve({ id: validFunnelId }) });
    expect(res.status).toBe(200);

    expect(mockFunnelStepUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: validStepId },
        data: expect.objectContaining({
          contentJson: [{ kind: 'hero', title: 'Version B Gagnante' }],
          abTestEnabled: false,
        }),
      }),
    );
  });

  it('GET /api/syncrolum/funnels/[id]/analytics calculates AOV, EPC and step conversion metrics', async () => {
    const validFunnelId = 'c0000000-0000-4000-8000-000000000003';
    const validStepId = 'd0000000-0000-4000-8000-000000000004';

    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'user_abidjan',
      organizationId: 'org_abidjan_mlm',
    });

    mockFunnelFindFirst.mockResolvedValueOnce({
      id: validFunnelId,
      name: 'Tunnel MLM',
      slug: 'tunnel-mlm',
      type: 'SALES',
      organizationId: 'org_abidjan_mlm',
      steps: [
        {
          id: validStepId,
          name: 'Bon de Commande',
          slug: 'commande',
          stepType: 'CHECKOUT',
          position: 0,
          abTestEnabled: false,
          abSplitPercent: 50,
        },
      ],
    });

    mockFunnelEventGroupBy.mockResolvedValueOnce([
      {
        stepId: validStepId,
        eventType: 'VIEW',
        variant: 'A',
        _count: { id: 4 },
        _sum: { revenueXof: 0 },
      },
      {
        stepId: validStepId,
        eventType: 'PURCHASE',
        variant: 'A',
        _count: { id: 2 },
        _sum: { revenueXof: 80000 },
      },
    ]);

    mockFunnelEventFindMany.mockResolvedValueOnce([
      { sessionId: 'sess_1', eventType: 'VIEW', revenueXof: null },
      { sessionId: 'sess_2', eventType: 'VIEW', revenueXof: null },
      { sessionId: 'sess_3', eventType: 'VIEW', revenueXof: null },
      { sessionId: 'sess_4', eventType: 'VIEW', revenueXof: null },
      { sessionId: 'sess_1', eventType: 'PURCHASE', revenueXof: 50000 },
      { sessionId: 'sess_2', eventType: 'PURCHASE', revenueXof: 30000 },
    ]);

    mockFunnelEventFindMany.mockResolvedValueOnce([
      {
        id: 'ev_1',
        eventType: 'PURCHASE',
        variant: 'A',
        revenueXof: 50000,
        createdAt: new Date('2026-11-20T00:00:00Z'),
        step: { id: validStepId, name: 'Bon de Commande', stepType: 'CHECKOUT' },
        contact: {
          id: 'cnt_1',
          firstName: 'Mamadou',
          lastName: 'Yeo',
          email: 'yeo@test.ci',
          phone: '+22501020304',
        },
      },
    ]);

    const { GET } = await import('./[id]/analytics/route');
    const req = new NextRequest(
      `http://localhost/api/syncrolum/funnels/${validFunnelId}/analytics?period=30d`,
    );
    const res = await GET(req, { params: Promise.resolve({ id: validFunnelId }) });

    expect(res.status).toBe(200);
    const data = await res.json();
    const summary = data.summary;
    expect(summary.totalViews).toBe(4);
    expect(summary.totalPurchases).toBe(2);
    expect(summary.totalRevenueXof).toBe(80000);
    expect(summary.aovXof).toBe(40000); // 80000 / 2 buyers
    expect(summary.epcXof).toBe(20000); // 80000 / 4 views
    expect(summary.overallConversionRate).toBe(50); // (2 / 4) * 100
  });
});
