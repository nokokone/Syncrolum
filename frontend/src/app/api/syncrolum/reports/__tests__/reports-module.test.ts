import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();

const mockContactCount = vi.fn();
const mockContactGroupBy = vi.fn();
const mockContactFindMany = vi.fn();

const mockDealCount = vi.fn();
const mockDealAggregate = vi.fn();

const mockOpportunityCount = vi.fn();
const mockOpportunityAggregate = vi.fn();
const mockOpportunityFindMany = vi.fn();

const mockTaskCount = vi.fn();
const mockTaskFindMany = vi.fn();

const mockAppointmentCount = vi.fn();
const mockAppointmentFindMany = vi.fn();

const mockFormCount = vi.fn();
const mockFormSubmissionCount = vi.fn();

const mockCampaignCount = vi.fn();

const mockPaymentTransactionFindMany = vi.fn();

const mockManualActionItemFindMany = vi.fn();

const mockOrganizationMemberFindMany = vi.fn();

const mockAdAccountConnectionFindUnique = vi.fn();
const mockAdAccountConnectionFindMany = vi.fn();
const mockAdAccountConnectionUpsert = vi.fn();
const mockAdAccountConnectionDeleteMany = vi.fn();

const mockAdCampaignMetricFindMany = vi.fn();

vi.mock('@/app/api/syncrolum/_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) =>
    NextResponse.json({ error: message || code, code }, { status }),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    contact: {
      count: (...args: unknown[]) => mockContactCount(...args),
      groupBy: (...args: unknown[]) => mockContactGroupBy(...args),
      findMany: (...args: unknown[]) => mockContactFindMany(...args),
    },
    deal: {
      count: (...args: unknown[]) => mockDealCount(...args),
      aggregate: (...args: unknown[]) => mockDealAggregate(...args),
    },
    opportunity: {
      count: (...args: unknown[]) => mockOpportunityCount(...args),
      aggregate: (...args: unknown[]) => mockOpportunityAggregate(...args),
      findMany: (...args: unknown[]) => mockOpportunityFindMany(...args),
    },
    task: {
      count: (...args: unknown[]) => mockTaskCount(...args),
      findMany: (...args: unknown[]) => mockTaskFindMany(...args),
    },
    appointment: {
      count: (...args: unknown[]) => mockAppointmentCount(...args),
      findMany: (...args: unknown[]) => mockAppointmentFindMany(...args),
    },
    form: {
      count: (...args: unknown[]) => mockFormCount(...args),
    },
    formSubmission: {
      count: (...args: unknown[]) => mockFormSubmissionCount(...args),
    },
    campaign: {
      count: (...args: unknown[]) => mockCampaignCount(...args),
    },
    paymentTransaction: {
      findMany: (...args: unknown[]) => mockPaymentTransactionFindMany(...args),
    },
    manualActionItem: {
      findMany: (...args: unknown[]) => mockManualActionItemFindMany(...args),
    },
    organizationMember: {
      findMany: (...args: unknown[]) => mockOrganizationMemberFindMany(...args),
    },
    adAccountConnection: {
      findUnique: (...args: unknown[]) => mockAdAccountConnectionFindUnique(...args),
      findMany: (...args: unknown[]) => mockAdAccountConnectionFindMany(...args),
      upsert: (...args: unknown[]) => mockAdAccountConnectionUpsert(...args),
      deleteMany: (...args: unknown[]) => mockAdAccountConnectionDeleteMany(...args),
    },
    adCampaignMetric: {
      findMany: (...args: unknown[]) => mockAdCampaignMetricFindMany(...args),
    },
  },
}));

import { GET as getOverview } from '../overview/route';
import { GET as getAds } from '../ads/route';
import {
  GET as getAdConnections,
  POST as postAdConnection,
  DELETE as deleteAdConnection,
} from '../ads/connections/route';
import { GET as getAttribution } from '../attribution/route';
import { GET as getCalls } from '../calls/route';
import { GET as getAgents } from '../agents/route';
import { GET as getAppointments } from '../appointments/route';
import { GET as getExport } from '../export/route';

describe('Reports Module V2 — API Suite', () => {
  const orgId = 'org-reports-test-123';
  const userId = 'user-reports-test-456';

  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUserAndOrg.mockResolvedValue({
      userId,
      organizationId: orgId,
      membership: { role: 'OWNER' },
    });
  });

  describe('1. GET /api/syncrolum/reports/overview', () => {
    it('returns 401 when unauthenticated', async () => {
      mockRequireUserAndOrg.mockResolvedValueOnce(
        NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
      );
      const req = new NextRequest('http://localhost:3003/api/syncrolum/reports/overview');
      const res = await getOverview(req);
      expect(res.status).toBe(401);
    });

    it('aggregates real database KPIs with date range', async () => {
      mockContactCount.mockResolvedValueOnce(120).mockResolvedValueOnce(45);
      mockContactGroupBy.mockResolvedValueOnce([
        { stage: 'LEAD', _count: 60 },
        { stage: 'CUSTOMER', _count: 30 },
      ]);
      mockDealCount.mockResolvedValueOnce(25).mockResolvedValueOnce(10).mockResolvedValueOnce(6);
      mockDealAggregate.mockResolvedValueOnce({ _sum: { valueCents: 5000000 }, _count: 4 });
      mockOpportunityAggregate.mockResolvedValueOnce({ _sum: { value: 250000 }, _count: 2 });
      mockTaskCount.mockResolvedValueOnce(50).mockResolvedValueOnce(20).mockResolvedValueOnce(15);
      mockAppointmentCount.mockResolvedValueOnce(18).mockResolvedValueOnce(8);
      mockFormCount.mockResolvedValueOnce(5);
      mockFormSubmissionCount.mockResolvedValueOnce(32);
      mockCampaignCount.mockResolvedValueOnce(3).mockResolvedValueOnce(2);

      mockContactFindMany.mockResolvedValueOnce([{ createdAt: new Date() }]);
      mockOpportunityFindMany.mockResolvedValueOnce([{ createdAt: new Date(), value: 10000 }]);
      mockAppointmentFindMany.mockResolvedValueOnce([{ startAt: new Date() }]);

      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/reports/overview?startDate=2026-11-01&endDate=2026-11-22',
      );
      const res = await getOverview(req);
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.startDate).toBe('2026-11-01');
      expect(json.endDate).toBe('2026-11-22');
      expect(json.kpis.contacts.total).toBe(120);
      expect(json.kpis.contacts.inRange).toBe(45);
      expect(json.kpis.wonDeals.count).toBe(6);
      expect(json.contactsByStage).toHaveLength(4);
    });
  });

  describe('2. GET /api/syncrolum/reports/ads', () => {
    it('returns empty totals when not connected and sample disabled', async () => {
      mockAdAccountConnectionFindUnique.mockResolvedValueOnce(null);
      mockAdCampaignMetricFindMany.mockResolvedValueOnce([]);

      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/reports/ads?provider=GOOGLE_ADS',
      );
      const res = await getAds(req);
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.isConnected).toBe(false);
      expect(json.usingSample).toBe(false);
      expect(json.totals.impressions).toBe(0);
      expect(json.campaigns).toEqual([]);
    });

    it('returns demonstration sample data when requested', async () => {
      mockAdAccountConnectionFindUnique.mockResolvedValueOnce(null);
      mockAdCampaignMetricFindMany.mockResolvedValueOnce([]);

      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/reports/ads?provider=GOOGLE_ADS&sample=true',
      );
      const res = await getAds(req);
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.usingSample).toBe(true);
      expect(json.totals.impressions).toBeGreaterThan(0);
      expect(json.campaigns.length).toBeGreaterThan(0);
    });

    it('computes real totals from AdCampaignMetric when connected', async () => {
      mockAdAccountConnectionFindUnique.mockResolvedValueOnce({
        status: 'CONNECTED',
        accountId: '123-456-7890',
        accountName: 'Test Google Ads',
        currency: 'XOF',
        lastSyncedAt: new Date(),
      });

      const today = new Date('2026-11-20T10:00:00Z');
      mockAdCampaignMetricFindMany.mockResolvedValueOnce([
        {
          id: 'metric-1',
          campaignExternalId: 'c-1',
          campaignName: 'Campagne Retargeting',
          status: 'ACTIVE',
          date: today,
          impressions: 1000,
          clicks: 100,
          conversions: 10,
          sales: 5,
          costCents: 5000000,
          revenueCents: 15000000,
        },
      ]);

      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/reports/ads?provider=GOOGLE_ADS',
      );
      const res = await getAds(req);
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.isConnected).toBe(true);
      expect(json.totals.impressions).toBe(1000);
      expect(json.totals.clicks).toBe(100);
      expect(json.totals.conversions).toBe(10);
      expect(json.totals.clientSpends).toBe(50000);
      expect(json.campaigns[0].campaignName).toBe('Campagne Retargeting');
      expect(json.campaigns[0].roiPercent).toBe(200);
    });
  });

  describe('3. Ads Connections CRUD', () => {
    it('saves a new connection via POST', async () => {
      mockAdAccountConnectionUpsert.mockResolvedValueOnce({
        id: 'conn-1',
        provider: 'GOOGLE_ADS',
        accountName: 'Mon Compte Ads',
        accountId: '999-888-7777',
        status: 'CONNECTED',
      });

      const req = new NextRequest('http://localhost:3003/api/syncrolum/reports/ads/connections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'GOOGLE_ADS',
          accountId: '999-888-7777',
          accountName: 'Mon Compte Ads',
          currency: 'XOF',
        }),
      });

      const res = await postAdConnection(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.connection.accountName).toBe('Mon Compte Ads');
    });

    it('disconnects an account via DELETE', async () => {
      mockAdAccountConnectionDeleteMany.mockResolvedValueOnce({ count: 1 });

      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/reports/ads/connections?provider=GOOGLE_ADS',
        {
          method: 'DELETE',
        },
      );

      const res = await deleteAdConnection(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.disconnected).toBe('GOOGLE_ADS');
    });
  });

  describe('4. GET /api/syncrolum/reports/attribution', () => {
    it('aggregates real conversions and revenue by source', async () => {
      mockContactFindMany.mockResolvedValueOnce([
        {
          id: 'ct-1',
          firstName: 'Jean',
          lastName: 'Koffi',
          source: 'facebook_ads',
          stage: 'CUSTOMER',
          createdAt: new Date(),
        },
        {
          id: 'ct-2',
          firstName: 'Awa',
          lastName: 'Diallo',
          source: 'google_search',
          stage: 'LEAD',
          createdAt: new Date(),
        },
      ]);
      mockOpportunityFindMany.mockResolvedValueOnce([
        {
          id: 'op-1',
          contactId: 'ct-1',
          name: 'Pack Pro',
          value: 75000,
          source: 'facebook_ads',
          createdAt: new Date(),
        },
      ]);
      mockPaymentTransactionFindMany.mockResolvedValueOnce([
        { id: 'tx-1', contactId: 'ct-1', amount: 75000, method: 'WAVE', createdAt: new Date() },
      ]);

      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/reports/attribution?mode=SOURCE',
      );
      const res = await getAttribution(req);
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.totalContacts).toBe(2);
      expect(json.totalConvertedContacts).toBe(1);
      expect(json.conversionRate).toBe(50);
      expect(json.totalAttributedRevenue).toBe(150000);
    });
  });

  describe('5. GET /api/syncrolum/reports/calls', () => {
    it('aggregates real call statistics and answered rate', async () => {
      mockManualActionItemFindMany.mockResolvedValueOnce([
        {
          id: 'call-1',
          status: 'COMPLETED',
          createdAt: new Date(),
          contact: { firstName: 'Moussa', lastName: 'Camara', phone: '+22501020304' },
        },
        {
          id: 'call-2',
          status: 'SKIPPED',
          createdAt: new Date(),
          contact: { firstName: 'Serge', lastName: 'Kouassi', phone: '+22507080910' },
        },
      ]);

      const req = new NextRequest('http://localhost:3003/api/syncrolum/reports/calls');
      const res = await getCalls(req);
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.totalCalls).toBe(2);
      expect(json.answeredCalls).toBe(1);
      expect(json.missedCalls).toBe(1);
      expect(json.answerRate).toBe(50);
      expect(json.callLogs).toHaveLength(2);
    });
  });

  describe('6. GET /api/syncrolum/reports/agents', () => {
    it('ranks agents by revenue generated', async () => {
      mockOrganizationMemberFindMany.mockResolvedValueOnce([
        {
          userId: 'u-1',
          role: 'OWNER',
          user: { id: 'u-1', name: 'Marc Boss', email: 'marc@syncrolum.ci', image: null },
        },
        {
          userId: 'u-2',
          role: 'MEMBER',
          user: { id: 'u-2', name: 'Sarah Closer', email: 'sarah@syncrolum.ci', image: null },
        },
      ]);
      mockOpportunityFindMany.mockResolvedValueOnce([
        { ownerId: 'u-2', value: 120000 },
        { ownerId: 'u-2', value: 80000 },
        { ownerId: 'u-1', value: 50000 },
      ]);
      mockAppointmentFindMany.mockResolvedValueOnce([
        { assignedUserId: 'u-2', status: 'COMPLETED' },
      ]);
      mockTaskFindMany.mockResolvedValueOnce([]);

      const req = new NextRequest('http://localhost:3003/api/syncrolum/reports/agents');
      const res = await getAgents(req);
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.totalAgents).toBe(2);
      expect(json.totalTeamRevenue).toBe(250000);
      expect(json.topPerformer).toBe('Sarah Closer');
      expect(json.agents[0].name).toBe('Sarah Closer');
      expect(json.agents[0].revenueWon).toBe(200000);
    });
  });

  describe('7. GET /api/syncrolum/reports/appointments', () => {
    it('calculates appointment show rate and calendar grouping', async () => {
      mockAppointmentFindMany.mockResolvedValueOnce([
        {
          id: 'apt-1',
          title: 'Démo Produit',
          startAt: new Date(),
          status: 'COMPLETED',
          meetingUrl: 'https://meet.google.com/abc',
          contact: { firstName: 'Ali', lastName: 'Traoré' },
          calendar: { name: 'Démos Officielles' },
        },
        {
          id: 'apt-2',
          title: 'Closing Flash',
          startAt: new Date(),
          status: 'NO_SHOW',
          meetingUrl: null,
          contact: { firstName: 'Fatou', lastName: 'Bamba' },
          calendar: { name: 'Démos Officielles' },
        },
      ]);

      const req = new NextRequest('http://localhost:3003/api/syncrolum/reports/appointments');
      const res = await getAppointments(req);
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.totalBooked).toBe(2);
      expect(json.showed).toBe(1);
      expect(json.noShow).toBe(1);
      expect(json.showRate).toBe(50);
      expect(json.byCalendar[0].calendar).toBe('Démos Officielles');
    });
  });

  describe('8. GET /api/syncrolum/reports/export', () => {
    it('generates a valid CSV download with UTF-8 BOM', async () => {
      mockContactCount.mockResolvedValue(10);
      mockContactGroupBy.mockResolvedValue([]);
      mockDealCount.mockResolvedValue(5);
      mockDealAggregate.mockResolvedValue({ _sum: { valueCents: 100000 }, _count: 2 });
      mockOpportunityAggregate.mockResolvedValue({ _sum: { value: 0 }, _count: 0 });
      mockTaskCount.mockResolvedValue(4);
      mockAppointmentCount.mockResolvedValue(2);
      mockFormCount.mockResolvedValue(1);
      mockFormSubmissionCount.mockResolvedValue(3);
      mockCampaignCount.mockResolvedValue(1);
      mockContactFindMany.mockResolvedValue([]);
      mockOpportunityFindMany.mockResolvedValue([]);
      mockAppointmentFindMany.mockResolvedValue([]);

      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/reports/export?tab=overview',
      );
      const res = await getExport(req);
      expect(res.status).toBe(200);

      const contentType = res.headers.get('content-type');
      expect(contentType).toContain('text/csv');
      const disposition = res.headers.get('content-disposition');
      expect(disposition).toContain('rapport-overview');

      const buf = await res.arrayBuffer();
      const bytes = new Uint8Array(buf).slice(0, 3);
      expect(Array.from(bytes)).toEqual([0xef, 0xbb, 0xbf]);

      const text = new TextDecoder('utf-8').decode(buf);
      expect(text).toContain('Contacts');
    });
  });
});
