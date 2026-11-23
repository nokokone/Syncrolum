import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockRequireUserAndOrg = vi.fn();
const mockOrgFindUnique = vi.fn();
const mockUserFindUnique = vi.fn();
const mockContactCount = vi.fn();
const mockDealCount = vi.fn();
const mockTaskCount = vi.fn();
const mockAppointmentCount = vi.fn();
const mockFormCount = vi.fn();
const mockCampaignCount = vi.fn();
const mockSiteCount = vi.fn();
const mockAutomationCount = vi.fn();
const mockTestimonialCount = vi.fn();
const mockBulkJobCount = vi.fn();
const mockSocialFindMany = vi.fn();
const mockOrgMemberCount = vi.fn();
const mockTeamInviteCount = vi.fn();
const mockTeamInviteCreate = vi.fn();
const mockRewardClaimFindUnique = vi.fn();
const mockRewardClaimUpsert = vi.fn();

vi.mock('../../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) =>
    NextResponse.json({ error: code, message: message ?? code }, { status }),
  pickDefined: (obj: Record<string, unknown>) => {
    const out: Record<string, unknown> = {};
    for (const k in obj) {
      if (obj[k] !== undefined) out[k] = obj[k];
    }
    return out;
  },
}));

vi.mock('../../../_helpers', () => ({
  requireUserAndOrg: (...args: unknown[]) => mockRequireUserAndOrg(...args),
  jsonError: (code: string, status: number, message?: string) =>
    NextResponse.json({ error: code, message: message ?? code }, { status }),
  pickDefined: (obj: Record<string, unknown>) => {
    const out: Record<string, unknown> = {};
    for (const k in obj) {
      if (obj[k] !== undefined) out[k] = obj[k];
    }
    return out;
  },
}));

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    organization: {
      findUnique: (...args: unknown[]) => mockOrgFindUnique(...args),
    },
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
    },
    contact: {
      count: (...args: unknown[]) => mockContactCount(...args),
    },
    deal: {
      count: (...args: unknown[]) => mockDealCount(...args),
    },
    task: {
      count: (...args: unknown[]) => mockTaskCount(...args),
    },
    appointment: {
      count: (...args: unknown[]) => mockAppointmentCount(...args),
    },
    form: {
      count: (...args: unknown[]) => mockFormCount(...args),
    },
    campaign: {
      count: (...args: unknown[]) => mockCampaignCount(...args),
    },
    site: {
      count: (...args: unknown[]) => mockSiteCount(...args),
    },
    automation: {
      count: (...args: unknown[]) => mockAutomationCount(...args),
    },
    testimonial: {
      count: (...args: unknown[]) => mockTestimonialCount(...args),
    },
    contactBulkActionJob: {
      count: (...args: unknown[]) => mockBulkJobCount(...args),
    },
    socialConnection: {
      findMany: (...args: unknown[]) => mockSocialFindMany(...args),
    },
    organizationMember: {
      count: (...args: unknown[]) => mockOrgMemberCount(...args),
    },
    teamInvitation: {
      count: (...args: unknown[]) => mockTeamInviteCount(...args),
      create: (...args: unknown[]) => mockTeamInviteCreate(...args),
    },
    launchpadRewardClaim: {
      findUnique: (...args: unknown[]) => mockRewardClaimFindUnique(...args),
      upsert: (...args: unknown[]) => mockRewardClaimUpsert(...args),
    },
  },
}));

import { GET as getStatus } from '../status/route';
import { POST as inviteTeam } from '../invite-team/route';
import { POST as claimReward } from '../rewards/claim/route';

describe('Launchpad Hub V2 - API & Calculation Engine', () => {
  const fakeOrgId = 'org-launchpad-123';
  const fakeUserId = 'user-leader-456';

  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUserAndOrg.mockResolvedValue({
      organizationId: fakeOrgId,
      userId: fakeUserId,
      user: { id: fakeUserId, name: 'Amadou Kone' },
    });
    mockUserFindUnique.mockResolvedValue({ name: 'Amadou Kone' });
  });

  describe('GET /api/syncrolum/launchpad/status', () => {
    it('calculates progress and preserves all 10 canonical steps in 5 categories', async () => {
      mockOrgFindUnique.mockResolvedValue({
        id: fakeOrgId,
        name: 'Impact MLM Global',
        launchpadRewardClaims: [],
      });

      // Simuler : contact, task et deal réalisés
      mockContactCount.mockResolvedValue(5);
      mockDealCount.mockResolvedValue(2);
      mockTaskCount.mockResolvedValue(1);
      mockAppointmentCount.mockResolvedValue(0);
      mockFormCount.mockResolvedValue(0);
      mockCampaignCount.mockResolvedValue(0);
      mockSiteCount.mockResolvedValue(0);
      mockAutomationCount.mockResolvedValue(0);
      mockTestimonialCount.mockResolvedValue(0);
      mockBulkJobCount.mockResolvedValue(0);
      mockSocialFindMany.mockResolvedValue([]);
      mockOrgMemberCount.mockResolvedValue(1);
      mockTeamInviteCount.mockResolvedValue(0);

      const req = new NextRequest('http://localhost:3000/api/syncrolum/launchpad/status');
      const res = await getStatus(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.organization.name).toBe('Impact MLM Global');
      expect(json.userName).toBe('Amadou Kone');

      // 10 étapes canoniques + étapes de renfort réparties en 5 catégories
      expect(json.steps.length).toBeGreaterThanOrEqual(10);
      expect(json.categoryProgress.FOUNDATIONAL).toBeDefined();
      expect(json.categoryProgress.MARKETING_LEADS).toBeDefined();
      expect(json.categoryProgress.SALES_CONVERSATIONS).toBeDefined();
      expect(json.categoryProgress.WEBSITE_MONETIZATION).toBeDefined();
      expect(json.categoryProgress.NETWORK_TEAM).toBeDefined();

      // Vérification des 10 étapes canoniques préservées
      const stepKeys = json.steps.map((s: { key: string }) => s.key);
      expect(stepKeys).toContain('org');
      expect(stepKeys).toContain('contact');
      expect(stepKeys).toContain('deal');
      expect(stepKeys).toContain('task');
      expect(stepKeys).toContain('appointment');
      expect(stepKeys).toContain('form');
      expect(stepKeys).toContain('campaign');
      expect(stepKeys).toContain('site');
      expect(stepKeys).toContain('automation');
      expect(stepKeys).toContain('reputation');

      // Vérification de la complétion en temps réel
      const orgStep = json.steps.find((s: { key: string }) => s.key === 'org');
      const contactStep = json.steps.find((s: { key: string }) => s.key === 'contact');
      const appointmentStep = json.steps.find((s: { key: string }) => s.key === 'appointment');

      expect(orgStep.completed).toBe(true);
      expect(contactStep.completed).toBe(true);
      expect(appointmentStep.completed).toBe(false);

      // Récompenses calculées
      expect(json.rewards.KICKOFF_CALL).toBeDefined();
      expect(json.rewards.FIRST_TASK).toBeDefined();
      expect(json.rewards.PAID_PLAN).toBeDefined();
    });
  });

  describe('POST /api/syncrolum/launchpad/invite-team', () => {
    it('validates emails and creates team invitations for the organization', async () => {
      mockTeamInviteCreate.mockImplementation(({ data }) => ({
        id: 'invite-1',
        ...data,
      }));

      const req = new NextRequest('http://localhost:3000/api/syncrolum/launchpad/invite-team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emails: ['partenaire@syncrolum.com', 'filleul@syncrolum.com'],
          role: 'MEMBER',
        }),
      });

      const res = await inviteTeam(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.ok).toBe(true);
      expect(json.createdCount).toBe(2);
      expect(mockTeamInviteCreate).toHaveBeenCalledTimes(2);
      expect(mockTeamInviteCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organizationId: fakeOrgId,
            email: 'partenaire@syncrolum.com',
            role: 'MEMBER',
            status: 'PENDING',
          }),
        }),
      );
    });

    it('rejects invalid email formats', async () => {
      const req = new NextRequest('http://localhost:3000/api/syncrolum/launchpad/invite-team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emails: ['invalid-email-address'],
        }),
      });

      const res = await inviteTeam(req);
      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/syncrolum/launchpad/rewards/claim', () => {
    it('claims a valid reward and updates the reward claim status', async () => {
      mockRewardClaimFindUnique.mockResolvedValue(null);
      mockRewardClaimUpsert.mockResolvedValue({
        id: 'claim-1',
        organizationId: fakeOrgId,
        rewardKey: 'KICKOFF_CALL',
        status: 'CLAIMED',
        claimedAt: new Date(),
      });

      const req = new NextRequest('http://localhost:3000/api/syncrolum/launchpad/rewards/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rewardKey: 'KICKOFF_CALL',
        }),
      });

      const res = await claimReward(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.ok).toBe(true);
      expect(json.claim.status).toBe('CLAIMED');
      expect(mockRewardClaimUpsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            organizationId_rewardKey: {
              organizationId: fakeOrgId,
              rewardKey: 'KICKOFF_CALL',
            },
          },
          create: expect.objectContaining({
            organizationId: fakeOrgId,
            rewardKey: 'KICKOFF_CALL',
            status: 'CLAIMED',
          }),
        }),
      );
    });
  });
});
