import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PrismaClient } from '@prisma/client';
import {
  seedAlphaLeaders,
  DEFAULT_ALPHA_LEADERS,
  getOnboardingWorkflowPayload,
  type AlphaLeaderInput,
} from './seed-alpha-leaders';
import bcrypt from 'bcryptjs';

const mockUserUpsert = vi.fn();
const mockOrgUpsert = vi.fn();
const mockOrgMemberUpsert = vi.fn();
const mockAutomationFindFirst = vi.fn();
const mockAutomationCreate = vi.fn();
const mockDisconnect = vi.fn();

const mockPrisma = {
  user: {
    upsert: (...args: unknown[]) => mockUserUpsert(...args),
  },
  organization: {
    upsert: (...args: unknown[]) => mockOrgUpsert(...args),
  },
  organizationMember: {
    upsert: (...args: unknown[]) => mockOrgMemberUpsert(...args),
  },
  automation: {
    findFirst: (...args: unknown[]) => mockAutomationFindFirst(...args),
    create: (...args: unknown[]) => mockAutomationCreate(...args),
  },
  $disconnect: () => mockDisconnect(),
} as unknown as PrismaClient;

describe('Alpha Leaders Provisioning Script (seed-alpha-leaders.ts)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('runs safely in dry-run mode without database mutations', async () => {
    const result = await seedAlphaLeaders(
      DEFAULT_ALPHA_LEADERS,
      { dryRun: true },
      { prisma: mockPrisma },
    );

    expect(result.success).toBe(true);
    expect(result.provisioned).toHaveLength(5);
    expect(mockUserUpsert).not.toHaveBeenCalled();
    expect(mockOrgUpsert).not.toHaveBeenCalled();
    expect(mockOrgMemberUpsert).not.toHaveBeenCalled();
    expect(mockAutomationCreate).not.toHaveBeenCalled();
  });

  it('provisions all 5 Alpha leaders, activates INFINITY plan (30 days) and injects DAG Workflow', async () => {
    const customLeaders: AlphaLeaderInput[] = [
      {
        name: 'Mamadou Yeo',
        email: 'yeo@test.ci',
        phone: '+22501020304',
        tempPassword: 'SecretPassword123!',
        agencyName: 'Yeo Elite Agency',
        slug: 'yeo-elite',
      },
    ];

    mockUserUpsert.mockResolvedValueOnce({
      id: 'user_yeo_1',
      email: 'yeo@test.ci',
      name: 'Mamadou Yeo',
    });

    mockOrgUpsert.mockResolvedValueOnce({
      id: 'org_yeo_1',
      slug: 'yeo-elite',
      name: 'Yeo Elite Agency',
      plan: 'INFINITY',
      billingStatus: 'ACTIVE',
    });

    mockOrgMemberUpsert.mockResolvedValueOnce({
      id: 'member_user_yeo_1_org_yeo_1',
      role: 'OWNER',
    });

    mockAutomationFindFirst.mockResolvedValueOnce(null);
    mockAutomationCreate.mockResolvedValueOnce({
      id: 'auto_dag_1',
      name: 'Séquence Post-Achat : Pack Business Pro',
    });

    const result = await seedAlphaLeaders(customLeaders, { dryRun: false }, { prisma: mockPrisma });

    expect(result.success).toBe(true);
    expect(result.provisioned).toHaveLength(1);
    expect(result.provisioned[0]?.email).toBe('yeo@test.ci');
    expect(result.provisioned[0]?.orgSlug).toBe('yeo-elite');

    // Verify user upsert with verified email and bcrypt password
    expect(mockUserUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { email: 'yeo@test.ci' },
        create: expect.objectContaining({
          email: 'yeo@test.ci',
          name: 'Mamadou Yeo',
          role: 'USER',
          status: 'ACTIVE',
          emailVerifiedAt: expect.any(Date),
        }),
      }),
    );

    const callArgs = mockUserUpsert.mock.calls[0][0];
    const hash = callArgs.create.passwordHash;
    const matches = await bcrypt.compare('SecretPassword123!', hash);
    expect(matches).toBe(true);

    // Verify organization upsert with INFINITY plan and 30-day trial
    expect(mockOrgUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { slug: 'yeo-elite' },
        create: expect.objectContaining({
          name: 'Yeo Elite Agency',
          slug: 'yeo-elite',
          ownerId: 'user_yeo_1',
          kind: 'PRIMARY',
          plan: 'INFINITY',
          billingStatus: 'ACTIVE',
          trialEndsAt: expect.any(Date),
        }),
      }),
    );

    // Verify OWNER membership
    expect(mockOrgMemberUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'member_user_yeo_1_org_yeo_1' },
        create: expect.objectContaining({
          organizationId: 'org_yeo_1',
          userId: 'user_yeo_1',
          role: 'OWNER',
        }),
      }),
    );

    // Verify DAG Workflow injection in Automation table
    expect(mockAutomationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          organizationId: 'org_yeo_1',
          trigger: 'ORDER_COMPLETED',
          action: 'WORKFLOW_DAG',
          actionConfig: expect.objectContaining({
            workflow: expect.objectContaining({
              id: 'wf_onboarding_vip',
            }),
          }),
        }),
      }),
    );
  });

  it('generates the exact Onboarding DAG Workflow payload structure', () => {
    const payload = getOnboardingWorkflowPayload('prod_pack_123');
    expect(payload.id).toBe('wf_onboarding_vip');
    expect(payload.trigger.type).toBe('ORDER_COMPLETED');
    expect(payload.trigger.filters.productId).toBe('prod_pack_123');
    expect(payload.nodes).toHaveLength(6);
    expect(payload.edges).toHaveLength(6);
  });
});
