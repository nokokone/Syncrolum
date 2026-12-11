/* eslint-disable @typescript-eslint/no-explicit-any -- test file : les helpers agrégés listent tous les handlers du module, certains sont référencés dans d'autres tests du même fichier. */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireAgencyAccess = vi.fn();
const mockRequireAuth = vi.fn();

const mockAgencyFindFirst = vi.fn();
const mockAgencyFindUnique = vi.fn();
const mockAgencyCreate = vi.fn();
const mockAgencyUpdate = vi.fn();

const mockOrgFindMany = vi.fn();
const mockOrgFindFirst = vi.fn();
const mockOrgFindUnique = vi.fn();
const mockOrgCreate = vi.fn();
const mockOrgUpdate = vi.fn();

const mockPipelineCreate = vi.fn();
const mockPipelineFindMany = vi.fn();
const mockPipelineFindFirst = vi.fn();

const mockFormFindMany = vi.fn();
const mockCustomFieldFindMany = vi.fn();
const mockTriggerLinkFindMany = vi.fn();
const mockSnippetFindMany = vi.fn();

const mockSnapshotFindMany = vi.fn();
const mockSnapshotFindUnique = vi.fn();
const mockSnapshotFindFirst = vi.fn();
const mockSnapshotCreate = vi.fn();
const mockSnapshotUpdate = vi.fn();
const mockSnapshotDelete = vi.fn();

const mockSnapshotDeploymentCreate = vi.fn();
const mockSnapshotDeploymentUpdate = vi.fn();

const mockSaasPlanFindMany = vi.fn();
const mockSaasPlanCreate = vi.fn();
const mockSaasPlanUpdate = vi.fn();
const mockSaasPlanDelete = vi.fn();

const mockResellingConfigFindMany = vi.fn();
const mockResellingConfigUpsert = vi.fn();

const mockProspectFindMany = vi.fn();
const mockProspectFindFirst = vi.fn();
const mockProspectCreate = vi.fn();
const mockProspectUpdate = vi.fn();

const mockMarketingAuditFindMany = vi.fn();
const mockMarketingAuditFindFirst = vi.fn();
const mockMarketingAuditCreate = vi.fn();

const mockMarketplaceAppFindMany = vi.fn();
const mockMarketplaceAppUpsert = vi.fn();
const mockInstalledAppUpsert = vi.fn();
const mockInstalledAppDeleteMany = vi.fn();

const mockOrgMemberCreate = vi.fn();
const mockOrgMemberFindMany = vi.fn();
const mockContactCreateMany = vi.fn();

vi.mock('@/lib/server/agency/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/server/agency/auth')>();
  return {
    ...actual,
    requireAgencyAccess: (...args: unknown[]) => mockRequireAgencyAccess(...args),
  };
});

// Palier de l'agence : Scale / SaaS Pro dans ces tests de parcours, pour
// que les contrôles de plan (quota de sous-comptes, refacturation)
// laissent passer. Les refus sont testés dans plan-gates.test.ts.
vi.mock('@/lib/server/plans/resolve-plan', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/server/plans/resolve-plan')>();
  return {
    ...actual,
    resolveOrganizationPlan: async () => 'agency',
    resolveAgencyPlan: async () => 'agency',
    withAgencySubAccountSlot: async (_id: string, create: (tx: unknown) => unknown) =>
      create((await import('@/lib/server/prisma')).prisma),
    withParentSubAccountSlot: async (_id: string, create: (tx: unknown) => unknown) =>
      create((await import('@/lib/server/prisma')).prisma),
  };
});

vi.mock('@/lib/server/middleware', () => ({
  requireAuth: (...args: unknown[]) => mockRequireAuth(...args),
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    agency: {
      findFirst: (...args: unknown[]) => mockAgencyFindFirst(...args),
      findUnique: (...args: unknown[]) => mockAgencyFindUnique(...args),
      create: (...args: unknown[]) => mockAgencyCreate(...args),
      update: (...args: unknown[]) => mockAgencyUpdate(...args),
    },
    organization: {
      findMany: (...args: unknown[]) => mockOrgFindMany(...args),
      findFirst: (...args: unknown[]) => mockOrgFindFirst(...args),
      findUnique: (...args: unknown[]) => mockOrgFindUnique(...args),
      create: (...args: unknown[]) => mockOrgCreate(...args),
      update: (...args: unknown[]) => mockOrgUpdate(...args),
    },
    pipeline: {
      create: (...args: unknown[]) => mockPipelineCreate(...args),
      findMany: (...args: unknown[]) => mockPipelineFindMany(...args),
      findFirst: (...args: unknown[]) => mockPipelineFindFirst(...args),
    },
    form: {
      findMany: (...args: unknown[]) => mockFormFindMany(...args),
    },
    customField: {
      findMany: (...args: unknown[]) => mockCustomFieldFindMany(...args),
    },
    triggerLink: {
      findMany: (...args: unknown[]) => mockTriggerLinkFindMany(...args),
    },
    snippet: {
      findMany: (...args: unknown[]) => mockSnippetFindMany(...args),
    },
    accountSnapshot: {
      findMany: (...args: unknown[]) => mockSnapshotFindMany(...args),
      findUnique: (...args: unknown[]) => mockSnapshotFindUnique(...args),
      findFirst: (...args: unknown[]) => mockSnapshotFindFirst(...args),
      create: (...args: unknown[]) => mockSnapshotCreate(...args),
      update: (...args: unknown[]) => mockSnapshotUpdate(...args),
      delete: (...args: unknown[]) => mockSnapshotDelete(...args),
    },
    snapshotDeployment: {
      create: (...args: unknown[]) => mockSnapshotDeploymentCreate(...args),
      update: (...args: unknown[]) => mockSnapshotDeploymentUpdate(...args),
    },
    saasPlan: {
      findMany: (...args: unknown[]) => mockSaasPlanFindMany(...args),
      create: (...args: unknown[]) => mockSaasPlanCreate(...args),
      update: (...args: unknown[]) => mockSaasPlanUpdate(...args),
      delete: (...args: unknown[]) => mockSaasPlanDelete(...args),
    },
    resellingConfig: {
      findMany: (...args: unknown[]) => mockResellingConfigFindMany(...args),
      upsert: (...args: unknown[]) => mockResellingConfigUpsert(...args),
    },
    prospectAccount: {
      findMany: (...args: unknown[]) => mockProspectFindMany(...args),
      findFirst: (...args: unknown[]) => mockProspectFindFirst(...args),
      create: (...args: unknown[]) => mockProspectCreate(...args),
      update: (...args: unknown[]) => mockProspectUpdate(...args),
    },
    marketingAuditReport: {
      findMany: (...args: unknown[]) => mockMarketingAuditFindMany(...args),
      findFirst: (...args: unknown[]) => mockMarketingAuditFindFirst(...args),
      create: (...args: unknown[]) => mockMarketingAuditCreate(...args),
    },
    marketplaceApp: {
      findMany: (...args: unknown[]) => mockMarketplaceAppFindMany(...args),
      upsert: (...args: unknown[]) => mockMarketplaceAppUpsert(...args),
    },
    installedApp: {
      upsert: (...args: unknown[]) => mockInstalledAppUpsert(...args),
      deleteMany: (...args: unknown[]) => mockInstalledAppDeleteMany(...args),
    },
    organizationMember: {
      create: (...args: unknown[]) => mockOrgMemberCreate(...args),
      findMany: (...args: unknown[]) => mockOrgMemberFindMany(...args),
    },
    contact: {
      createMany: (...args: unknown[]) => mockContactCreateMany(...args),
    },
  },
}));

describe('Syncrolum Agency & SaaS Engine Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('1. Security & requireAgencyAccess Isolation', () => {
    it('rejects unauthenticated or unauthorized users with 403 Forbidden', async () => {
      mockRequireAgencyAccess.mockResolvedValue(
        NextResponse.json({ error: 'FORBIDDEN', message: 'Accès refusé' }, { status: 403 }),
      );

      const { GET } = await import('@/app/api/syncrolum/agency/dashboard/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/agency/dashboard');
      const res = await GET(req);

      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.error).toBe('FORBIDDEN');
    });

    it('grants access when user has valid agency credentials', async () => {
      mockRequireAgencyAccess.mockResolvedValue({
        userId: 'usr-agency-owner',
        agencyId: 'agency-alpha',
        agency: { id: 'agency-alpha', name: 'Elite Agency' },
        isOwner: true,
      });

      mockAgencyFindUnique.mockResolvedValue({
        id: 'agency-alpha',
        name: 'Elite Agency',
        stripeConnected: true,
        saspayConnected: true,
        createdAt: new Date(),
      });
      mockOrgFindMany.mockResolvedValue([]);
      mockSaasPlanFindMany.mockResolvedValue([]);

      const { GET } = await import('@/app/api/syncrolum/agency/dashboard/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/agency/dashboard');
      const res = await GET(req);

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.activeCustomers).toBe(0);
      expect(data.currency).toBe('XOF');
    });
  });

  describe('2. Sub-Accounts Management & Context Switching', () => {
    it('creates a new sub-account with initial pipeline and seeds', async () => {
      mockRequireAgencyAccess.mockResolvedValue({
        userId: 'usr-agency-owner',
        agencyId: 'agency-alpha',
      });

      mockOrgCreate.mockResolvedValue({
        id: 'org-sub-1',
        name: 'Clinique Cocody',
        slug: 'clinique-cocody-1234',
        agencyId: 'agency-alpha',
        accountType: 'CLIENT',
        status: 'ACTIVE',
      });
      mockOrgMemberCreate.mockResolvedValue({});
      mockPipelineCreate.mockResolvedValue({});
      mockContactCreateMany.mockResolvedValue({ count: 2 });

      const { POST } = await import('@/app/api/syncrolum/agency/sub-accounts/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/agency/sub-accounts', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Clinique Cocody',
          businessNiche: 'Santé',
          city: 'Abidjan',
          includeSampleData: true,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.subAccount.name).toBe('Clinique Cocody');
    });

    it('pauses and resumes a sub-account', async () => {
      mockRequireAgencyAccess.mockResolvedValue({
        userId: 'usr-agency-owner',
        agencyId: 'agency-alpha',
      });

      mockOrgFindFirst.mockResolvedValue({
        id: 'org-sub-1',
        agencyId: 'agency-alpha',
        status: 'ACTIVE',
      });

      mockOrgUpdate.mockResolvedValue({
        id: 'org-sub-1',
        status: 'PAUSED',
      });

      const { PATCH } = await import('@/app/api/syncrolum/agency/sub-accounts/[id]/route');
      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/agency/sub-accounts/org-sub-1',
        {
          method: 'PATCH',
          body: JSON.stringify({ action: 'PAUSE' }),
        },
      );

      const res = await PATCH(req, { params: Promise.resolve({ id: 'org-sub-1' }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(mockOrgUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { status: 'PAUSED' },
        }),
      );
    });

    it('switches context to sub-account and sets cookie headers', async () => {
      mockRequireAuth.mockResolvedValue({
        user: { sub: 'usr-agency-owner', email: 'owner@syncrolum.com' },
      });

      mockAgencyFindFirst.mockResolvedValue({
        id: 'agency-alpha',
        ownerId: 'usr-agency-owner',
        organizations: [],
      });

      mockOrgFindFirst.mockResolvedValue({
        id: 'org-sub-1',
        name: 'Clinique Cocody',
        slug: 'clinique-cocody',
      });

      const { POST } = await import('@/app/api/syncrolum/agency/context/switch/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/agency/context/switch', {
        method: 'POST',
        // Fix E-03c : verifyCsrf accepte same-origin — plus simple ici que
        // de poser cookie + header x-csrf-token dans le test unitaire.
        headers: { 'sec-fetch-site': 'same-origin' },
        body: JSON.stringify({ target: 'SUB_ACCOUNT', subAccountId: 'org-sub-1' }),
      });

      const res = await POST(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.target).toBe('SUB_ACCOUNT');
      expect(data.subAccountId).toBe('org-sub-1');
    });
  });

  describe('3. Snapshots Engine (Capture & Deployment)', () => {
    it('captures selective assets into an AccountSnapshot', async () => {
      mockRequireAgencyAccess.mockResolvedValue({
        userId: 'usr-agency-owner',
        agencyId: 'agency-alpha',
      });

      // Isolation : le compte source doit appartenir à l'agence.
      mockOrgFindFirst.mockResolvedValueOnce({ id: 'org-source-1' });
      mockPipelineFindMany.mockResolvedValue([{ name: 'Tunnel Principal', stages: [] }]);
      mockFormFindMany.mockResolvedValue([{ title: 'Contact VIP' }]);
      mockCustomFieldFindMany.mockResolvedValue([]);
      mockTriggerLinkFindMany.mockResolvedValue([]);
      mockSnippetFindMany.mockResolvedValue([]);

      mockSnapshotCreate.mockResolvedValue({
        id: 'snap-1',
        name: 'Template Agence Immo',
        version: 1,
        category: 'OWN',
      });

      const { POST } = await import('@/app/api/syncrolum/agency/snapshots/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/agency/snapshots', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Template Agence Immo',
          sourceOrganizationId: 'org-source-1',
          industry: 'Immobilier',
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.snapshot.name).toBe('Template Agence Immo');
    });

    it('deploys snapshot to target organizations with conflict strategy', async () => {
      mockRequireAgencyAccess.mockResolvedValue({
        userId: 'usr-agency-owner',
        agencyId: 'agency-alpha',
      });

      // Isolation : snapshot chargé avec le filtre agence, cibles vérifiées.
      mockSnapshotFindFirst.mockResolvedValueOnce({
        id: 'snap-1',
        name: 'Template Agence Immo',
        assetsPayload: {
          pipelines: [{ name: 'Tunnel Immobilier', stages: [{ name: 'Visite', order: 0 }] }],
        },
      });

      mockOrgFindMany.mockResolvedValueOnce([{ id: 'org-target-1' }]);
      mockSnapshotDeploymentCreate.mockResolvedValue({ id: 'deploy-1' });
      mockSnapshotDeploymentUpdate.mockResolvedValue({});
      mockPipelineFindFirst.mockResolvedValue(null);
      mockPipelineCreate.mockResolvedValue({});

      const { POST } = await import('@/app/api/syncrolum/agency/snapshots/[id]/deploy/route');
      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/agency/snapshots/snap-1/deploy',
        {
          method: 'POST',
          body: JSON.stringify({
            targetOrganizationIds: ['org-target-1'],
            selectedAssets: ['all'],
            conflictStrategy: 'OVERWRITE',
            mode: 'EXECUTE',
          }),
        },
      );

      const res = await POST(req, { params: Promise.resolve({ id: 'snap-1' }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.results[0].success).toBe(true);
    });
  });

  describe('4. SaaS Configurator & Plans', () => {
    it('creates a SaaS plan with monthly/annual pricing and trial days', async () => {
      mockRequireAgencyAccess.mockResolvedValue({
        userId: 'usr-agency-owner',
        agencyId: 'agency-alpha',
      });

      mockSaasPlanCreate.mockResolvedValue({
        id: 'plan-pro',
        name: 'Plan Pro Agency',
        monthlyPriceCents: 49000,
        annualPriceCents: 490000,
        currency: 'XOF',
        trialDays: 14,
        saleLinkSlug: 'plan-pro-agency-1234',
      });

      const { POST } = await import('@/app/api/syncrolum/agency/saas-plans/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/agency/saas-plans', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Plan Pro Agency',
          monthlyPriceCents: 49000,
          annualPriceCents: 490000,
          trialDays: 14,
          features: { crm: true, ai: true },
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.plan.saleLinkSlug).toBeDefined();
    });
  });

  describe('5. Prospecting & 1-Click Conversion', () => {
    it('creates a prospect and automatically generates an audit report', async () => {
      mockRequireAgencyAccess.mockResolvedValue({
        userId: 'usr-agency-owner',
        agencyId: 'agency-alpha',
      });

      mockProspectCreate.mockResolvedValue({
        id: 'prospect-1',
        businessName: 'Restaurant Le Wafou',
        city: 'Abidjan',
        status: 'OPEN',
      });

      mockProspectFindFirst.mockResolvedValue({
        id: 'prospect-1',
        agencyId: 'agency-alpha',
        city: 'Abidjan',
      });

      mockMarketingAuditCreate.mockResolvedValue({
        id: 'audit-1',
        onlineHealthScore: 78,
        shareToken: 'share-tok-123',
      });

      const { POST } = await import('@/app/api/syncrolum/agency/prospecting/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/agency/prospecting', {
        method: 'POST',
        body: JSON.stringify({
          businessName: 'Restaurant Le Wafou',
          city: 'Abidjan',
          website: 'https://lewafou.ci',
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.prospect.businessName).toBe('Restaurant Le Wafou');
    });

    it('converts a prospect to a live sub-account in 1 click', async () => {
      mockRequireAgencyAccess.mockResolvedValue({
        userId: 'usr-agency-owner',
        agencyId: 'agency-alpha',
      });

      mockProspectFindFirst.mockResolvedValue({
        id: 'prospect-1',
        agencyId: 'agency-alpha',
        businessName: 'Restaurant Le Wafou',
        phone: '+22507000000',
        city: 'Abidjan',
        country: 'Côte d’Ivoire',
      });

      mockOrgCreate.mockResolvedValue({
        id: 'org-converted-1',
        name: 'Restaurant Le Wafou',
        status: 'ACTIVE',
      });
      mockOrgMemberCreate.mockResolvedValue({});
      mockPipelineCreate.mockResolvedValue({});
      mockProspectUpdate.mockResolvedValue({
        id: 'prospect-1',
        status: 'CLOSED_WON',
        convertedOrganizationId: 'org-converted-1',
      });

      const { POST } = await import('@/app/api/syncrolum/agency/prospecting/[id]/convert/route');
      const req = new NextRequest(
        'http://localhost:3003/api/syncrolum/agency/prospecting/prospect-1/convert',
        {
          method: 'POST',
        },
      );

      const res = await POST(req, { params: Promise.resolve({ id: 'prospect-1' }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.subAccount.id).toBe('org-converted-1');
    });
  });

  describe('6. Reselling Margins & Multipliers', () => {
    it('retrieves reselling services and updates margins', async () => {
      mockRequireAgencyAccess.mockResolvedValue({
        userId: 'usr-agency-owner',
        agencyId: 'agency-alpha',
      });

      mockResellingConfigFindMany.mockResolvedValue([
        {
          serviceKey: 'WHATSAPP',
          wholesalePriceCents: 10,
          resellPriceCents: 25,
          markupMultiplier: 2.5,
          enabled: true,
        },
      ]);

      const { GET } = await import('@/app/api/syncrolum/agency/reselling/route');
      const req = new NextRequest('http://localhost:3003/api/syncrolum/agency/reselling');
      const res = await GET(req);

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.services.length).toBe(10);
      const whatsapp = data.services.find((s: any) => s.serviceKey === 'WHATSAPP');
      expect(whatsapp.markupMultiplier).toBe(2.5);
    });
  });
});
