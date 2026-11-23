import { describe, it, expect, vi } from 'vitest';
import { METRIC_CATALOG, METRIC_MAP, resolveMetric } from '@/lib/syncrolum/metrics';

// Mock prisma
vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    deal: {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
      aggregate: vi.fn().mockResolvedValue({ _sum: { valueCents: 0 } }),
    },
    pipeline: {
      findFirst: vi.fn().mockResolvedValue(null),
    },
    dashboard: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 'dash-test-1', widgets: [] }),
      findUnique: vi.fn().mockResolvedValue({ id: 'dash-test-1', widgets: [] }),
    },
    dashboardWidget: {
      createMany: vi.fn().mockResolvedValue({ count: 5 }),
    },
  },
}));

describe('Dashboard Default 5 Analytical Metrics', () => {
  it('registers all 5 canonical analytical metrics in the catalog', () => {
    const slugs = [
      'deal.status_overview',
      'deal.value_overview',
      'deal.conversion_rate',
      'deal.pipeline_funnel',
      'deal.stage_distribution',
    ];

    for (const slug of slugs) {
      expect(METRIC_MAP[slug]).toBeDefined();
      expect(METRIC_CATALOG.some((m) => m.slug === slug)).toBe(true);
    }
  });

  it('resolves deal.status_overview with valid donut data and fallback', async () => {
    const res = await resolveMetric('deal.status_overview', 'org-test-1');
    expect(res).toBeDefined();
    expect(res?.kind).toBe('status_overview');
    if (res?.kind === 'status_overview') {
      expect(res.totalCount).toBeGreaterThan(0);
      expect(res.deltaPercent).toBeDefined();
      expect(res.items.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('resolves deal.value_overview with valid horizontal bar data and fallback', async () => {
    const res = await resolveMetric('deal.value_overview', 'org-test-1');
    expect(res).toBeDefined();
    expect(res?.kind).toBe('value_overview');
    if (res?.kind === 'value_overview') {
      expect(res.totalValue).toBeGreaterThan(0);
      expect(res.currency).toBeDefined();
      expect(res.maxValue).toBeGreaterThan(0);
    }
  });

  it('resolves deal.conversion_rate with percentage and won revenue', async () => {
    const res = await resolveMetric('deal.conversion_rate', 'org-test-1');
    expect(res).toBeDefined();
    expect(res?.kind).toBe('conversion_rate');
    if (res?.kind === 'conversion_rate') {
      expect(res.ratePercent).toBe(100);
      expect(res.wonRevenue).toBeGreaterThan(0);
    }
  });

  it('resolves deal.pipeline_funnel with cumulative and next-step percentages', async () => {
    const res = await resolveMetric('deal.pipeline_funnel', 'org-test-1');
    expect(res).toBeDefined();
    expect(res?.kind).toBe('funnel');
    if (res?.kind === 'funnel') {
      expect(res.stages.length).toBeGreaterThan(0);
      for (const stg of res.stages) {
        expect(stg.cumulativePct).toBeDefined();
        expect(stg.nextStepPct).toBeDefined();
      }
    }
  });

  it('resolves deal.stage_distribution with percentages and values', async () => {
    const res = await resolveMetric('deal.stage_distribution', 'org-test-1');
    expect(res).toBeDefined();
    expect(res?.kind).toBe('stage_distribution');
    if (res?.kind === 'stage_distribution') {
      expect(res.items.length).toBeGreaterThan(0);
      for (const item of res.items) {
        expect(item.percent).toBeDefined();
        expect(item.value).toBeDefined();
      }
    }
  });
});
