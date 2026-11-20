import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mockFunnelEventCreate = vi.fn();
const mockFunnelStepFindUnique = vi.fn();
const mockFunnelStepFindFirst = vi.fn();
const mockContactFindFirst = vi.fn();
const mockContactCreate = vi.fn();
const mockContactUpdate = vi.fn();
const mockOrderCreate = vi.fn();
const mockOrderUpdate = vi.fn();
const mockTransactionCreate = vi.fn();
const mockTransactionUpdateMany = vi.fn();
const mockFireAutomations = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    funnelEvent: {
      create: (...args: unknown[]) => mockFunnelEventCreate(...args),
    },
    funnelStep: {
      findUnique: (...args: unknown[]) => mockFunnelStepFindUnique(...args),
      findFirst: (...args: unknown[]) => mockFunnelStepFindFirst(...args),
    },
    contact: {
      findFirst: (...args: unknown[]) => mockContactFindFirst(...args),
      create: (...args: unknown[]) => mockContactCreate(...args),
      update: (...args: unknown[]) => mockContactUpdate(...args),
    },
    order: {
      create: (...args: unknown[]) => mockOrderCreate(...args),
      update: (...args: unknown[]) => mockOrderUpdate(...args),
    },
    transaction: {
      create: (...args: unknown[]) => mockTransactionCreate(...args),
      updateMany: (...args: unknown[]) => mockTransactionUpdateMany(...args),
    },
  },
}));

vi.mock('@/lib/server/redis', () => ({
  redis: null,
  getRedis: () => null,
}));

vi.mock('@/lib/syncrolum/automations', () => ({
  fireAutomations: (...args: unknown[]) => mockFireAutomations(...args),
}));

vi.mock('@/lib/server/payments/provider-singleton', () => ({
  getProvider: () => ({
    charge: vi.fn().mockResolvedValue({
      chargeId: 'bic_charge_123',
      checkoutUrl: 'https://checkout.bictorys.com/pay/123',
    }),
  }),
}));

describe('Public Funnel Engine APIs', () => {
  const validFunnelId = 'a0000000-0000-4000-8000-000000000001';
  const validStepId = 'b0000000-0000-4000-8000-000000000002';
  const validNextStepId = 'c0000000-0000-4000-8000-000000000003';

  beforeEach(() => {
    mockFunnelEventCreate.mockReset();
    mockFunnelStepFindUnique.mockReset();
    mockFunnelStepFindFirst.mockReset();
    mockContactFindFirst.mockReset();
    mockContactCreate.mockReset();
    mockContactUpdate.mockReset();
    mockOrderCreate.mockReset();
    mockOrderUpdate.mockReset();
    mockTransactionCreate.mockReset();
    mockTransactionUpdateMany.mockReset();
    mockFireAutomations.mockReset();
  });

  it('POST /api/public/funnels/track records visitor events', async () => {
    mockFunnelStepFindFirst.mockResolvedValueOnce({
      id: validStepId,
      funnelId: validFunnelId,
    });

    mockFunnelEventCreate.mockResolvedValueOnce({
      id: 'evt_1',
      funnelId: validFunnelId,
      stepId: validStepId,
      eventType: 'VIEW',
    });

    const { POST } = await import('./track/route');
    const req = new NextRequest('http://localhost/api/public/funnels/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        funnelId: validFunnelId,
        stepId: validStepId,
        sessionId: 'session_test_12345678',
        eventType: 'VIEW',
        variant: 'A',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);

    expect(mockFunnelEventCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          funnelId: validFunnelId,
          stepId: validStepId,
          eventType: 'VIEW',
          variant: 'A',
        }),
      }),
    );
  });

  it('POST /api/public/funnels/optin upserts Contact, fires FORM_SUBMITTED automation, and resolves nextStepUrl', async () => {
    mockFunnelStepFindFirst.mockResolvedValueOnce({
      id: validStepId,
      funnelId: validFunnelId,
      nextStepId: validNextStepId,
      funnel: {
        organizationId: 'org_lead_gen',
        slug: 'recrutement-express',
        organization: { slug: 'team-diamant' },
      },
    });

    mockFunnelStepFindUnique.mockResolvedValueOnce({
      slug: 'presentation-video',
    });

    mockContactFindFirst.mockResolvedValueOnce(null);
    mockContactCreate.mockResolvedValueOnce({
      id: 'contact_new_1',
      organizationId: 'org_lead_gen',
      email: 'filleul@example.com',
      tags: ['funnel_optin'],
    });

    mockFunnelEventCreate.mockResolvedValueOnce({ id: 'evt_optin' });

    const { POST } = await import('./optin/route');
    const req = new NextRequest('http://localhost/api/public/funnels/optin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        funnelId: validFunnelId,
        stepId: validStepId,
        sessionId: 'session_test_12345678',
        name: 'Amadou Kone',
        email: 'filleul@example.com',
        phone: '+22507000000',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.contactId).toBe('contact_new_1');
    expect(data.nextStepUrl).toBe('/f/team-diamant/recrutement-express/presentation-video');

    expect(mockFireAutomations).toHaveBeenCalledWith(
      'org_lead_gen',
      'FORM_SUBMITTED',
      expect.objectContaining({
        contactId: 'contact_new_1',
      }),
    );
  });

  it('POST /api/public/funnels/checkout enforces server-side price calculation and Order Bump addition', async () => {
    mockFunnelStepFindUnique.mockResolvedValueOnce({
      id: validStepId,
      funnelId: validFunnelId,
      slug: 'commande',
      nextStepId: validNextStepId,
      funnel: {
        organizationId: 'org_sub_1',
        slug: 'pack-mlm',
        status: 'PUBLISHED',
        organization: { id: 'org_sub_1', slug: 'team-pro', name: 'Team Pro' },
      },
      offers: [
        {
          id: 'off_main',
          offerType: 'MAIN',
          type: 'MAIN',
          title: 'Pack Starter',
          name: 'Pack Starter',
          priceXof: 25000,
          courseId: 'crs_starter',
          applyTag: 'client_starter',
        },
        {
          id: 'off_bump',
          offerType: 'ORDER_BUMP',
          type: 'ORDER_BUMP',
          title: 'Kit Audio Clôture Express',
          name: 'Kit Audio Clôture Express',
          priceXof: 7500,
          courseId: 'crs_audio',
          applyTag: 'bump_audio_achete',
        },
      ],
    });

    mockFunnelStepFindUnique.mockResolvedValueOnce({
      slug: 'offre-exclusive-upsell',
    });

    mockContactFindFirst.mockResolvedValueOnce(null);
    mockContactCreate.mockResolvedValueOnce({
      id: 'contact_buyer_1',
      organizationId: 'org_sub_1',
      email: 'client@example.com',
    });

    mockOrderCreate.mockResolvedValueOnce({
      id: 'order_funnel_100',
      amount: 32500,
    });
    mockTransactionCreate.mockResolvedValueOnce({ id: 'tx_funnel_100' });
    mockFunnelEventCreate.mockResolvedValue({ id: 'evt_100' });

    const { POST } = await import('./checkout/route');
    const req = new NextRequest('http://localhost/api/public/funnels/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        funnelId: validFunnelId,
        stepId: validStepId,
        mainOfferId: 'off_main',
        acceptOrderBump: true, // Accepte le bump
        provider: 'BICTORYS',
        customer: {
          name: 'Konan Yao',
          email: 'client@example.com',
          phone: '+22501020304',
        },
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);

    // Amount must strictly be 25000 + 7500 = 32500 XOF
    expect(data.amountXof).toBe(32500);
    expect(data.hasBump).toBe(true);

    expect(mockOrderCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          amount: 32500,
          currency: 'XOF',
          metadata: expect.objectContaining({
            acceptOrderBump: true,
            bumpOfferId: 'off_bump',
          }),
        }),
      }),
    );
  });

  it('POST /api/public/funnels/checkout links parentOrderId for Mobile Money Upsells', async () => {
    mockFunnelStepFindUnique.mockResolvedValueOnce({
      id: validStepId,
      funnelId: validFunnelId,
      slug: 'upsell',
      nextStepId: null,
      funnel: {
        organizationId: 'org_sub_1',
        slug: 'pack-mlm',
        status: 'PUBLISHED',
        organization: { id: 'org_sub_1', slug: 'team-pro', name: 'Team Pro' },
      },
      offers: [
        {
          id: 'off_upsell',
          type: 'UPSELL',
          name: 'Coaching VIP Accélérateur',
          priceXof: 50000,
          courseId: null,
          applyTag: 'client_coaching_vip',
        },
      ],
    });

    mockContactFindFirst.mockResolvedValueOnce({
      id: 'contact_buyer_1',
      organizationId: 'org_sub_1',
      email: 'client@example.com',
      tags: ['funnel_buyer'],
    });

    mockContactUpdate.mockResolvedValueOnce({ id: 'contact_buyer_1' });
    mockOrderCreate.mockResolvedValueOnce({
      id: 'order_upsell_200',
      amount: 50000,
    });
    mockTransactionCreate.mockResolvedValueOnce({ id: 'tx_upsell_200' });
    mockFunnelEventCreate.mockResolvedValue({ id: 'evt_200' });

    const { POST } = await import('./checkout/route');
    const req = new NextRequest('http://localhost/api/public/funnels/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        funnelId: validFunnelId,
        stepId: validStepId,
        mainOfferId: 'off_upsell',
        acceptOrderBump: false,
        provider: 'BICTORYS',
        parentOrderId: 'order_funnel_100', // Linked to initial purchase
        customer: {
          name: 'Konan Yao',
          email: 'client@example.com',
        },
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);

    expect(mockOrderCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          parentOrderId: 'order_funnel_100',
          amount: 50000,
        }),
      }),
    );
  });
});
