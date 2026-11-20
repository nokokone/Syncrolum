import { describe, it, expect, vi } from 'vitest';
import type { Prisma } from '@prisma/client';
import {
  FUNNEL_TEMPLATES,
  instantiateFunnelFromTemplate,
  type FunnelType,
} from './funnel-templates';

describe('Funnel Template Registry', () => {
  const expectedTemplates: FunnelType[] = [
    'LEAD_GEN',
    'LEAD_MAGNET',
    'WEBINAR',
    'SALES',
    'UPSELL_DOWNSELL',
    'SUBSCRIPTION',
    'COURSE_LAUNCH',
    'BOOKING',
    'AFFILIATE',
    'RETENTION',
  ];

  it('exposes all 10 pre-wired templates with valid metadata and non-empty steps', () => {
    expect(Object.keys(FUNNEL_TEMPLATES)).toHaveLength(10);

    for (const key of expectedTemplates) {
      const tmpl = FUNNEL_TEMPLATES[key];
      expect(tmpl).toBeDefined();
      expect(tmpl.name.length).toBeGreaterThan(3);
      expect(tmpl.description.length).toBeGreaterThan(10);
      expect(tmpl.steps.length).toBeGreaterThanOrEqual(2);

      for (const step of tmpl.steps) {
        expect(step.name).toBeTruthy();
        expect(step.slug).toBeTruthy();
        expect(step.stepType).toBeTruthy();
        expect(Array.isArray(step.defaultContent)).toBe(true);
      }
    }
  });

  it('UPSELL_DOWNSELL template includes MAIN, ORDER_BUMP, UPSELL and DOWNSELL offers', () => {
    const tmpl = FUNNEL_TEMPLATES.UPSELL_DOWNSELL;
    const checkoutStep = tmpl.steps.find((s) => s.stepType === 'CHECKOUT');
    expect(checkoutStep).toBeDefined();
    expect(checkoutStep?.defaultOffers).toBeDefined();

    const mainOffer = checkoutStep?.defaultOffers?.find((o) => o.offerType === 'MAIN');
    const bumpOffer = checkoutStep?.defaultOffers?.find((o) => o.offerType === 'ORDER_BUMP');
    expect(mainOffer).toBeDefined();
    expect(mainOffer?.priceXof).toBe(20000);
    expect(bumpOffer).toBeDefined();
    expect(bumpOffer?.priceXof).toBe(7500);

    const upsellStep = tmpl.steps.find((s) => s.stepType === 'UPSELL');
    expect(upsellStep?.defaultOffers?.some((o) => o.offerType === 'UPSELL')).toBe(true);

    const downsellStep = tmpl.steps.find((s) => s.stepType === 'DOWNSELL');
    expect(downsellStep?.defaultOffers?.some((o) => o.offerType === 'DOWNSELL')).toBe(true);
  });

  it('instantiateFunnelFromTemplate executes atomic transaction and links nextStepId / altStepId', async () => {
    const createdSteps: Array<{ id: string; name: string; slug: string; position: number }> = [];
    const updatedSteps: Record<string, { nextStepId?: string | null; altStepId?: string | null }> =
      {};
    const createdOffers: Array<{ title: string; priceXof: number }> = [];

    const mockTx = {
      funnel: {
        create: vi.fn().mockResolvedValue({
          id: 'fn_test_1',
          organizationId: 'org_test_1',
          name: 'Tunnel Vente Test',
          slug: 'tunnel-vente-test',
          type: 'UPSELL_DOWNSELL',
        }),
      },
      funnelStep: {
        create: vi
          .fn()
          .mockImplementation(
            async ({ data }: { data: { name: string; slug: string; position: number } }) => {
              const stepObj = {
                id: `st_${createdSteps.length + 1}`,
                name: data.name,
                slug: data.slug,
                position: data.position,
              };
              createdSteps.push(stepObj);
              return stepObj;
            },
          ),
        update: vi
          .fn()
          .mockImplementation(
            async ({
              where,
              data,
            }: {
              where: { id: string };
              data: { nextStepId?: string; altStepId?: string };
            }) => {
              updatedSteps[where.id] = data;
              return { id: where.id, ...data };
            },
          ),
      },
      funnelOffer: {
        create: vi
          .fn()
          .mockImplementation(async ({ data }: { data: { title: string; priceXof: number } }) => {
            createdOffers.push(data);
            return { id: `of_${createdOffers.length}`, ...data };
          }),
      },
    } as unknown as Prisma.TransactionClient;

    const result = await instantiateFunnelFromTemplate({
      prisma: mockTx,
      organizationId: 'org_test_1',
      templateKey: 'UPSELL_DOWNSELL',
      name: 'Mon Super Tunnel',
      customSlug: 'mon-super-tunnel',
    });

    expect(result.id).toBe('fn_test_1');
    expect(mockTx.funnel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          organizationId: 'org_test_1',
          slug: 'mon-super-tunnel',
        }),
      }),
    );

    // Verify all steps were created
    const templateStepsCount = FUNNEL_TEMPLATES.UPSELL_DOWNSELL.steps.length;
    expect(createdSteps).toHaveLength(templateStepsCount);

    // Verify step linking (nextStepId and altStepId updates were made)
    expect(Object.keys(updatedSteps).length).toBeGreaterThan(0);

    // Verify offers were created
    expect(createdOffers.length).toBeGreaterThanOrEqual(4);
  });
});
