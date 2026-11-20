import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
vi.mock('@/app/api/syncrolum/_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number) =>
    new Response(JSON.stringify({ error: code }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
}));

const mockPolicyFindUnique = vi.fn();
const mockPolicyUpsert = vi.fn();
const mockRateFindMany = vi.fn();
const mockDispatchLogFindMany = vi.fn();

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    messagingRoutingPolicy: {
      findUnique: (...args: unknown[]) => mockPolicyFindUnique(...args),
      upsert: (...args: unknown[]) => mockPolicyUpsert(...args),
    },
    messagingRate: {
      findMany: (...args: unknown[]) => mockRateFindMany(...args),
    },
    messageDispatchLog: {
      findMany: (...args: unknown[]) => mockDispatchLogFindMany(...args),
    },
  },
}));

const mockDispatchSmartMessage = vi.fn();
vi.mock('@/lib/syncrolum/messaging/smart-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/syncrolum/messaging/smart-router')>();
  return {
    ...actual,
    dispatchSmartMessage: (...args: unknown[]) => mockDispatchSmartMessage(...args),
  };
});

describe('Smart Messaging Router API Endpoints', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/syncrolum/messaging/policy returns organization routing policy', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'usr_1',
      organizationId: 'org_abidjan',
    });

    mockPolicyFindUnique.mockResolvedValueOnce({
      id: 'pol_1',
      organizationId: 'org_abidjan',
      channelOrder: ['WHATSAPP', 'SMS'],
      fallbackDelayS: 30,
      optimizeFor: 'COST',
      createdAt: new Date('2026-11-20T00:00:00Z'),
      updatedAt: new Date('2026-11-20T00:00:00Z'),
    });

    const { GET } = await import('./policy/route');
    const req = new NextRequest('http://localhost/api/syncrolum/messaging/policy');
    const res = await GET(req);

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.policy.channelOrder).toEqual(['WHATSAPP', 'SMS']);
    expect(data.policy.optimizeFor).toBe('COST');
  });

  it('PUT /api/syncrolum/messaging/policy validates and updates policy', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'usr_1',
      organizationId: 'org_abidjan',
    });

    mockPolicyUpsert.mockResolvedValueOnce({
      id: 'pol_1',
      organizationId: 'org_abidjan',
      channelOrder: ['SMS', 'WHATSAPP'],
      fallbackDelayS: 45,
      optimizeFor: 'DELIVERABILITY',
      updatedAt: new Date('2026-11-20T00:00:00Z'),
    });

    const { PUT } = await import('./policy/route');
    const req = new NextRequest('http://localhost/api/syncrolum/messaging/policy', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channelOrder: ['SMS', 'WHATSAPP'],
        fallbackDelayS: 45,
        optimizeFor: 'DELIVERABILITY',
      }),
    });

    const res = await PUT(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.policy.optimizeFor).toBe('DELIVERABILITY');
  });

  it('GET /api/syncrolum/messaging/rates lists rates filtered by country', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'usr_1',
      organizationId: 'org_abidjan',
    });

    mockRateFindMany.mockResolvedValueOnce([
      {
        id: 'r_1',
        countryCode: 'CI',
        dialPrefix: '+225',
        channel: 'WHATSAPP',
        provider: 'WASENDER',
        costXof: 10,
        sellPriceXof: 15,
        isActive: true,
        updatedAt: new Date('2026-11-20T00:00:00Z'),
      },
    ]);

    const { GET } = await import('./rates/route');
    const req = new NextRequest('http://localhost/api/syncrolum/messaging/rates?countryCode=CI');
    const res = await GET(req);

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.rates).toHaveLength(1);
    expect(data.rates[0].provider).toBe('WASENDER');
    expect(data.rates[0].sellPriceXof).toBe(15);
  });

  it('POST /api/syncrolum/messaging/dispatch executes dispatch through smart router', async () => {
    mockRequireUserAndOrg.mockResolvedValueOnce({
      userId: 'usr_1',
      organizationId: 'org_abidjan',
    });

    mockDispatchSmartMessage.mockResolvedValueOnce({
      ok: true,
      logId: 'disp_log_456',
      resolvedChannel: 'WHATSAPP',
      providerUsed: 'WASENDER',
      fallbackCount: 0,
      billedXof: 15,
      attempts: [],
    });

    const { POST } = await import('./dispatch/route');
    const req = new NextRequest('http://localhost/api/syncrolum/messaging/dispatch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipientPhone: '+2250708091011',
        body: 'Message de test',
        requestedChannel: 'AUTO',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.resolvedChannel).toBe('WHATSAPP');
    expect(data.billedXof).toBe(15);
  });
});
