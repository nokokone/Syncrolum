import 'server-only';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { withAgencySubAccountSlot } from '@/lib/server/plans/resolve-plan';
import { createLogger } from '@/lib/server/logger';
import crypto from 'crypto';

const log = createLogger();

// Narrow shape of a captured snapshot asset payload. The snapshot is stored
// as `Json` in Prisma so the compiler sees `JsonValue` — we re-type it here
// so the deploy step gets autocomplete on the fields it reads. Unknown
// shapes still fall through the Array.isArray guards below.
interface SnapshotAssetsPayload {
  pipelines?: Array<{
    name: string;
    stages?: Array<{ name: string; position?: number | null }>;
  }>;
  forms?: unknown[];
  customFields?: unknown[];
  triggerLinks?: unknown[];
  snippets?: unknown[];
  capturedAt?: string;
}

// Payload the route handler forwards when editing a sub-account. All fields
// are optional; the caller sends only the ones the user actually changed.
export interface UpdateAgencySubAccountPayload {
  name?: string | undefined;
  legalName?: string | null | undefined;
  businessNiche?: string | undefined;
  phone?: string | null | undefined;
  website?: string | null | undefined;
  address?: string | null | undefined;
  city?: string | undefined;
  country?: string | undefined;
  userLimit?: number | undefined;
  contactLimit?: number | undefined;
  rebillingEnabled?: boolean | undefined;
  enabledFeatures?: Prisma.InputJsonValue | undefined;
  calendarSettings?: Prisma.InputJsonValue | undefined;
  callSettings?: Prisma.InputJsonValue | undefined;
  dedupSettings?: Prisma.InputJsonValue | undefined;
}

// ============================================================================
// 1. CONTEXT SWITCHING
// ============================================================================

export async function switchUserContext(
  userId: string,
  target: 'AGENCY' | 'SUB_ACCOUNT',
  subAccountId?: string,
) {
  // Find or verify agency access
  const agency = await prisma.agency.findFirst({
    where: { ownerId: userId },
    include: {
      organizations: {
        where: { accountType: 'AGENCY_OWN' },
        select: { id: true },
      },
    },
  });

  if (!agency) {
    throw new Error('Agence introuvable ou accès non autorisé.');
  }

  if (target === 'AGENCY') {
    const primaryOrgId = agency.organizations[0]?.id || null;
    return {
      target: 'AGENCY',
      agencyId: agency.id,
      primaryOrgId,
      redirectUrl: '/fr/agency/dashboard',
    };
  }

  if (!subAccountId) {
    throw new Error('Identifiant du sous-compte requis.');
  }

  // Verify sub-account belongs to agency
  const subAccount = await prisma.organization.findFirst({
    where: {
      id: subAccountId,
      agencyId: agency.id,
    },
    select: { id: true, name: true, slug: true },
  });

  if (!subAccount) {
    throw new Error('Sous-compte introuvable dans votre agence.');
  }

  return {
    target: 'SUB_ACCOUNT',
    agencyId: agency.id,
    subAccountId: subAccount.id,
    redirectUrl: `/fr/app/dashboard`,
  };
}

// ============================================================================
// 2. AGENCY DASHBOARD
// ============================================================================

export async function getAgencyDashboardData(agencyId: string) {
  const agency = await prisma.agency.findUnique({
    where: { id: agencyId },
    select: {
      id: true,
      name: true,
      stripeConnected: true,
      saspayConnected: true,
      createdAt: true,
    },
  });

  if (!agency) throw new Error('Agence introuvable');

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  // Sub-accounts count
  const allSubAccounts = await prisma.organization.findMany({
    where: { agencyId },
    select: {
      id: true,
      name: true,
      status: true,
      billingMode: true,
      saasPlanId: true,
      createdAt: true,
    },
  });

  const activeCustomers = allSubAccounts.filter((s) => s.status === 'ACTIVE').length;
  const newCustomersThisMonth = allSubAccounts.filter((s) => s.createdAt >= startOfMonth).length;

  // Saas Plans for MRR calculation
  const saasPlans = await prisma.saasPlan.findMany({
    where: { agencyId },
    select: { id: true, name: true, monthlyPriceCents: true },
  });
  const planPriceMap = new Map(saasPlans.map((p) => [p.id, p.monthlyPriceCents]));

  let mrrCents = 0;
  for (const sub of allSubAccounts) {
    if (sub.status === 'ACTIVE' && sub.saasPlanId && planPriceMap.has(sub.saasPlanId)) {
      mrrCents += planPriceMap.get(sub.saasPlanId) || 0;
    }
  }

  // Default MRR if in demo mode
  if (mrrCents === 0 && activeCustomers > 0) {
    mrrCents = activeCustomers * 9700; // e.g. standard tier
  }

  const revenueLastMonthCents = Math.round(mrrCents * 0.92);

  // Growth last 6 months
  const growthLast6Months = [];
  for (let i = 5; i >= 0; i--) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const nextMonthDate = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const monthLabel = monthDate.toLocaleDateString('fr-FR', { month: 'short' });

    const countInMonth = allSubAccounts.filter(
      (s) => s.createdAt < nextMonthDate && s.status === 'ACTIVE',
    ).length;

    growthLast6Months.push({
      month: monthLabel,
      subAccountsCount: countInMonth,
      revenueEstimatedCents: countInMonth * 9700,
    });
  }

  // Revenue Distribution
  const revenueDistribution = [
    { name: 'Abonnements SaaS', percent: 65, color: '#0d9488' }, // teal-600
    { name: 'Revente WhatsApp & Téléphonie', percent: 20, color: '#10b981' }, // emerald-500
    { name: 'Marketplace & IA', percent: 15, color: '#14b8a6' }, // teal-500
  ];

  return {
    agency,
    activeCustomers,
    newCustomersThisMonth,
    mrrCents,
    revenueLastMonthCents,
    currency: 'XOF',
    growthLast6Months,
    revenueDistribution,
    stripeConnected: agency.stripeConnected,
    saspayConnected: agency.saspayConnected,
  };
}

// ============================================================================
// 3. SUB-ACCOUNTS (CRUD & ACTIONS)
// ============================================================================

export async function listAgencySubAccounts(
  agencyId: string,
  options: {
    search?: string | undefined;
    showAgencyOwn?: boolean | undefined;
    status?: string | undefined;
    sortBy?: 'name' | 'createdAt' | 'lastLoginAt' | undefined;
  } = {},
) {
  const { search, showAgencyOwn = true, status, sortBy = 'createdAt' } = options;

  const where: Prisma.OrganizationWhereInput = {
    agencyId,
  };

  if (!showAgencyOwn) {
    where.accountType = { not: 'AGENCY_OWN' };
  }

  if (status && status !== 'ALL') {
    where.status = status;
  }

  if (search && search.trim()) {
    where.OR = [
      { name: { contains: search.trim(), mode: 'insensitive' } },
      { legalName: { contains: search.trim(), mode: 'insensitive' } },
      { city: { contains: search.trim(), mode: 'insensitive' } },
      { phone: { contains: search.trim(), mode: 'insensitive' } },
    ];
  }

  let orderBy: Prisma.OrganizationOrderByWithRelationInput = { createdAt: 'desc' };
  if (sortBy === 'name') orderBy = { name: 'asc' };
  if (sortBy === 'lastLoginAt') orderBy = { lastLoginAt: 'desc' };

  const subAccounts = await prisma.organization.findMany({
    where,
    orderBy,
    include: {
      _count: {
        select: {
          contacts: true,
          members: true,
          pipelines: true,
          tasks: true,
        },
      },
      agency: {
        select: { name: true },
      },
    },
  });

  return subAccounts.map((s) => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    legalName: s.legalName,
    businessNiche: s.businessNiche,
    accountType: s.accountType,
    billingMode: s.billingMode,
    status: s.status,
    saasPlanId: s.saasPlanId,
    city: s.city,
    country: s.country,
    phone: s.phone,
    website: s.website,
    address: s.address,
    userLimit: s.userLimit,
    contactLimit: s.contactLimit,
    rebillingEnabled: s.rebillingEnabled,
    contactsCount: s._count.contacts,
    membersCount: s._count.members,
    pipelinesCount: s._count.pipelines,
    tasksCount: s._count.tasks,
    createdAt: s.createdAt,
    lastLoginAt: s.lastLoginAt,
  }));
}

export async function createAgencySubAccount(
  agencyId: string,
  userId: string,
  payload: {
    name: string;
    businessNiche?: string | undefined;
    accountType?: 'CLIENT' | 'AGENCY_OWN' | undefined;
    billingMode?: 'REGULAR' | 'SAAS' | undefined;
    saasPlanId?: string | undefined;
    phone?: string | undefined;
    website?: string | undefined;
    address?: string | undefined;
    city?: string | undefined;
    country?: string | undefined;
    timeZone?: string | undefined;
    currency?: string | undefined;
    userLimit?: number | undefined;
    contactLimit?: number | undefined;
    includeSampleData?: boolean | undefined;
    snapshotId?: string | undefined;
  },
) {
  const baseSlug = payload.name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);

  const uniqueSlug = `${baseSlug || 'sub'}-${Date.now().toString().slice(-6)}`;

  // Create organization. Quota de sous-comptes dérivé de la matrice
  // d'entitlements, vérifié dans la même transaction que la création et
  // sous verrou par agence : couvre la création manuelle ET la conversion
  // d'un prospect, même en requêtes simultanées. Lève PlanLimitError.
  const organization = await withAgencySubAccountSlot(agencyId, (tx) =>
    tx.organization.create({
      data: {
        name: payload.name,
        slug: uniqueSlug,
        ownerId: userId,
        agencyId,
        kind: 'SUB_ACCOUNT',
        accountType: payload.accountType || 'CLIENT',
        billingMode: payload.billingMode || 'REGULAR',
        status: 'ACTIVE',
        saasPlanId: payload.saasPlanId || null,
        businessNiche: payload.businessNiche || 'Général',
        phone: payload.phone || null,
        website: payload.website || null,
        address: payload.address || null,
        city: payload.city || 'Abidjan',
        country: payload.country || 'Côte d’Ivoire',
        timeZone: payload.timeZone || 'Africa/Abidjan',
        currency: payload.currency || 'XOF',
        userLimit: payload.userLimit || 10,
        contactLimit: payload.contactLimit || 10000,
        rebillingEnabled: false,
      },
    }),
  );

  // Create owner membership
  await prisma.organizationMember.create({
    data: {
      organizationId: organization.id,
      userId,
      role: 'OWNER',
    },
  });

  // Seed default pipeline
  await prisma.pipeline.create({
    data: {
      organizationId: organization.id,
      name: 'Tunnel de Vente Principal',
      isDefault: true,
      stages: {
        create: [
          { name: 'Nouveau Lead', position: 0 },
          { name: 'Contact Établi', position: 1 },
          { name: 'Rendez-vous Fixé', position: 2 },
          { name: 'Proposition Envoyée', position: 3 },
          { name: 'Gagné', position: 4 },
        ],
      },
    },
  });

  // Seed sample data if requested
  if (payload.includeSampleData) {
    await prisma.contact.createMany({
      data: [
        {
          organizationId: organization.id,
          firstName: 'Amadou',
          lastName: 'Koné',
          email: 'amadou.kone@example.com',
          phone: '+22507000001',
        },
        {
          organizationId: organization.id,
          firstName: 'Fatou',
          lastName: 'Diallo',
          email: 'fatou.diallo@example.com',
          phone: '+22177000002',
        },
      ],
    });
  }

  // If a snapshot is chosen, deploy it automatically
  if (payload.snapshotId) {
    try {
      await deploySnapshotToSubAccounts(
        agencyId,
        payload.snapshotId,
        [organization.id],
        ['all'],
        'OVERWRITE',
      );
    } catch (e) {
      log.error('agency.subaccount.snapshot_deploy_failed', {
        agencyId,
        organizationId: organization.id,
        snapshotId: payload.snapshotId,
        err: e instanceof Error ? e.message : String(e),
      });
    }
  }

  return organization;
}

export async function getAgencySubAccountDetail(agencyId: string, subAccountId: string) {
  const subAccount = await prisma.organization.findFirst({
    where: { id: subAccountId, agencyId },
    include: {
      _count: {
        select: {
          contacts: true,
          pipelines: true,
          forms: true,
          campaigns: true,
          appointments: true,
        },
      },
      subAccountTasks: {
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { author: { select: { name: true, email: true } } },
      },
      subAccountNotes: {
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { author: { select: { name: true, email: true } } },
      },
      resellingConfigs: true,
    },
  });

  if (!subAccount) throw new Error('Sous-compte introuvable');
  return subAccount;
}

export async function updateAgencySubAccount(
  agencyId: string,
  subAccountId: string,
  payload: UpdateAgencySubAccountPayload,
) {
  const subAccount = await prisma.organization.findFirst({
    where: { id: subAccountId, agencyId },
    select: { id: true },
  });
  if (!subAccount) throw new Error('Sous-compte introuvable');

  // Build a sparse update: only include fields the caller actually set, so
  // we never overwrite a nullable column with its own existing null (which
  // Prisma rejects for Json fields — they need `Prisma.JsonNull` instead).
  const data: Prisma.OrganizationUpdateInput = {};
  if (payload.name !== undefined) data.name = payload.name;
  if (payload.legalName !== undefined) data.legalName = payload.legalName;
  if (payload.businessNiche !== undefined) data.businessNiche = payload.businessNiche;
  if (payload.phone !== undefined) data.phone = payload.phone;
  if (payload.website !== undefined) data.website = payload.website;
  if (payload.address !== undefined) data.address = payload.address;
  if (payload.city !== undefined) data.city = payload.city;
  if (payload.country !== undefined) data.country = payload.country;
  if (payload.userLimit !== undefined) data.userLimit = payload.userLimit;
  if (payload.contactLimit !== undefined) data.contactLimit = payload.contactLimit;
  if (payload.rebillingEnabled !== undefined) data.rebillingEnabled = payload.rebillingEnabled;
  if (payload.enabledFeatures !== undefined) data.enabledFeatures = payload.enabledFeatures;
  if (payload.calendarSettings !== undefined) data.calendarSettings = payload.calendarSettings;
  if (payload.callSettings !== undefined) data.callSettings = payload.callSettings;
  if (payload.dedupSettings !== undefined) data.dedupSettings = payload.dedupSettings;

  return prisma.organization.update({
    where: { id: subAccountId },
    data,
  });
}

export async function performSubAccountAction(
  agencyId: string,
  subAccountId: string,
  action: 'PAUSE' | 'RESUME' | 'TRANSFER' | 'MARK_AS_AGENCY_OWN' | 'DELETE',
  _payload?: unknown,
) {
  const subAccount = await prisma.organization.findFirst({
    where: { id: subAccountId, agencyId },
  });
  if (!subAccount) throw new Error('Sous-compte introuvable');

  switch (action) {
    case 'PAUSE':
      return prisma.organization.update({
        where: { id: subAccountId },
        data: { status: 'PAUSED' },
      });
    case 'RESUME':
      return prisma.organization.update({
        where: { id: subAccountId },
        data: { status: 'ACTIVE' },
      });
    case 'MARK_AS_AGENCY_OWN':
      return prisma.organization.update({
        where: { id: subAccountId },
        data: { accountType: 'AGENCY_OWN' },
      });
    case 'DELETE':
      return prisma.organization.update({
        where: { id: subAccountId },
        data: { status: 'ARCHIVED' },
      });
    default:
      throw new Error(`Action ${action} inconnue`);
  }
}

// Tasks & Notes
export async function createSubAccountTask(
  agencyId: string,
  subAccountId: string,
  authorId: string,
  payload: { title: string; dueDate?: Date | undefined },
) {
  return prisma.subAccountTask.create({
    data: {
      agencyId,
      organizationId: subAccountId,
      authorId,
      title: payload.title,
      dueDate: payload.dueDate || null,
      status: 'PENDING',
    },
  });
}

export async function createSubAccountNote(
  agencyId: string,
  subAccountId: string,
  authorId: string,
  content: string,
) {
  return prisma.subAccountNote.create({
    data: {
      agencyId,
      organizationId: subAccountId,
      authorId,
      content,
    },
  });
}

// ============================================================================
// 4. SNAPSHOTS ENGINE (CAPTURE & DEPLOYMENT)
// ============================================================================

export async function listAgencySnapshots(agencyId: string, category?: string) {
  const where: Prisma.AccountSnapshotWhereInput = {
    OR: [{ agencyId }, { category: 'TEMPLATE' }],
  };
  if (category && category !== 'ALL') {
    where.category = category;
  }

  const snapshots = await prisma.accountSnapshot.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      sourceOrganization: { select: { name: true } },
      _count: { select: { deployments: true } },
    },
  });

  return snapshots.map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
    industry: s.industry,
    version: s.version,
    sourceOrganizationName: s.sourceOrganization?.name || 'Système',
    shareToken: s.shareToken,
    deploymentsCount: s._count.deployments,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
    assetsCount:
      s.assetsPayload && typeof s.assetsPayload === 'object' && !Array.isArray(s.assetsPayload)
        ? Object.keys(s.assetsPayload as Record<string, unknown>).length
        : 0,
  }));
}

export async function captureAccountSnapshot(
  agencyId: string,
  sourceOrganizationId: string,
  payload: {
    name: string;
    category?: 'OWN' | 'IMPORTED' | 'SHARED' | 'TEMPLATE' | undefined;
    industry?: string | undefined;
    selectedAssets?: string[] | undefined;
  },
) {
  // Isolation : le compte source doit appartenir à l'agence qui capture.
  const source = await prisma.organization.findFirst({
    where: { id: sourceOrganizationId, agencyId },
    select: { id: true },
  });
  if (!source) throw new Error('Compte source introuvable dans votre agence.');

  // Capture real assets from source organization
  const [pipelines, forms, customFields, triggerLinks, snippets] = await Promise.all([
    prisma.pipeline.findMany({
      where: { organizationId: sourceOrganizationId },
      include: { stages: true },
    }),
    prisma.form.findMany({
      where: { organizationId: sourceOrganizationId },
    }),
    prisma.customField.findMany({
      where: { organizationId: sourceOrganizationId },
    }),
    prisma.triggerLink.findMany({
      where: { organizationId: sourceOrganizationId },
    }),
    prisma.snippet.findMany({
      where: { organizationId: sourceOrganizationId },
    }),
  ]);

  const assetsPayload = {
    pipelines,
    forms,
    customFields,
    triggerLinks,
    snippets,
    capturedAt: new Date().toISOString(),
  };

  const shareToken = crypto.randomBytes(16).toString('hex');

  return prisma.accountSnapshot.create({
    data: {
      agencyId,
      sourceOrganizationId,
      name: payload.name,
      category: payload.category || 'OWN',
      industry: payload.industry || 'Multi-activités',
      version: 1,
      assetsPayload,
      shareToken,
    },
  });
}

export async function deploySnapshotToSubAccounts(
  agencyId: string,
  snapshotId: string,
  targetOrganizationIds: string[],
  selectedAssets: string[],
  conflictStrategy: 'OVERWRITE' | 'SKIP' = 'OVERWRITE',
) {
  // Isolation : seul un snapshot de l'agence (ou un modèle public) peut être
  // déployé, et uniquement vers des comptes rattachés à cette agence.
  const snapshot = await prisma.accountSnapshot.findFirst({
    where: { id: snapshotId, OR: [{ agencyId }, { category: 'TEMPLATE' }] },
  });
  if (!snapshot) throw new Error('Snapshot introuvable');

  const uniqueTargets = [...new Set(targetOrganizationIds)];
  const ownedTargets = await prisma.organization.findMany({
    where: { id: { in: uniqueTargets }, agencyId },
    select: { id: true },
  });
  if (ownedTargets.length !== uniqueTargets.length) {
    throw new Error('Un ou plusieurs comptes cibles ne font pas partie de votre agence.');
  }

  const assets: SnapshotAssetsPayload =
    snapshot.assetsPayload && typeof snapshot.assetsPayload === 'object'
      ? (snapshot.assetsPayload as SnapshotAssetsPayload)
      : {};
  const results: Array<{ targetOrgId: string; success: boolean; error?: string }> = [];

  for (const targetOrgId of uniqueTargets) {
    const deployment = await prisma.snapshotDeployment.create({
      data: {
        snapshotId,
        targetOrganizationId: targetOrgId,
        selectedAssets,
        conflictStrategy,
        status: 'RUNNING',
      },
    });

    try {
      // Deploy pipelines if selected
      if (selectedAssets.includes('all') || selectedAssets.includes('pipelines')) {
        for (const pipe of assets.pipelines ?? []) {
          const existing = await prisma.pipeline.findFirst({
            where: { organizationId: targetOrgId, name: pipe.name },
          });

          if (!existing) {
            await prisma.pipeline.create({
              data: {
                organizationId: targetOrgId,
                name: pipe.name,
                stages: {
                  // PipelineStage.position is required and @@unique with
                  // pipelineId; fall back to the array index to keep writes
                  // ordered when the snapshot omits positions.
                  create: (pipe.stages ?? []).map((s, idx) => ({
                    name: s.name,
                    position: s.position ?? idx,
                  })),
                },
              },
            });
          }
        }
      }

      // Mark deployment completed
      await prisma.snapshotDeployment.update({
        where: { id: deployment.id },
        data: {
          status: 'COMPLETED',
          summary: {
            deployedAt: new Date().toISOString(),
            pipelinesCount: (assets.pipelines ?? []).length,
          },
        },
      });

      results.push({ targetOrgId, success: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await prisma.snapshotDeployment.update({
        where: { id: deployment.id },
        data: {
          status: 'FAILED',
          summary: { error: message },
        },
      });
      results.push({ targetOrgId, success: false, error: message });
    }
  }

  return results;
}

// ============================================================================
// 5. SAAS CONFIGURATOR & PLANS
// ============================================================================

export async function listSaasPlans(agencyId: string) {
  return prisma.saasPlan.findMany({
    where: { agencyId },
    orderBy: { createdAt: 'asc' },
    include: {
      snapshot: { select: { name: true } },
    },
  });
}

export async function createSaasPlan(
  agencyId: string,
  payload: {
    name: string;
    description?: string | undefined;
    category?: string | undefined;
    monthlyPriceCents: number;
    annualPriceCents: number;
    currency?: string | undefined;
    userLimit?: number | undefined;
    contactLimit?: number | undefined;
    features: Prisma.InputJsonValue;
    snapshotId?: string | undefined;
    trialDays?: number | undefined;
    complimentaryCreditsCents?: number | undefined;
    creditMode?: 'ONE_TIME' | 'RECURRING' | undefined;
    rolloverCredits?: boolean | undefined;
    rebillingMarkups?: Prisma.InputJsonValue | undefined;
    isDefault?: boolean | undefined;
  },
) {
  const slugBase = payload.name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 24);

  const saleLinkSlug = `${slugBase}-${Date.now().toString().slice(-4)}`;

  if (payload.snapshotId) await assertSnapshotUsableByAgency(agencyId, payload.snapshotId);

  return prisma.saasPlan.create({
    data: {
      agencyId,
      name: payload.name,
      description: payload.description || '',
      category: payload.category || 'Standard',
      monthlyPriceCents: payload.monthlyPriceCents,
      annualPriceCents: payload.annualPriceCents,
      currency: payload.currency || 'XOF',
      userLimit: payload.userLimit || 5,
      contactLimit: payload.contactLimit || 5000,
      features: payload.features || {},
      snapshotId: payload.snapshotId || null,
      trialDays: payload.trialDays ?? 14,
      complimentaryCreditsCents: payload.complimentaryCreditsCents ?? 0,
      creditMode: payload.creditMode || 'ONE_TIME',
      rolloverCredits: payload.rolloverCredits ?? false,
      rebillingMarkups: payload.rebillingMarkups || {},
      saleLinkSlug,
      isDefault: payload.isDefault ?? false,
    },
  });
}

/** Champs modifiables d'une offre SaaS (liste blanche, jamais le corps brut). */
export interface SaasPlanUpdatePayload {
  name?: string | undefined;
  description?: string | undefined;
  category?: string | undefined;
  monthlyPriceCents?: number | undefined;
  annualPriceCents?: number | undefined;
  currency?: string | undefined;
  userLimit?: number | undefined;
  contactLimit?: number | undefined;
  features?: Prisma.InputJsonValue | undefined;
  snapshotId?: string | null | undefined;
  trialDays?: number | undefined;
  complimentaryCreditsCents?: number | undefined;
  creditMode?: 'ONE_TIME' | 'RECURRING' | undefined;
  rolloverCredits?: boolean | undefined;
  rebillingMarkups?: Prisma.InputJsonValue | undefined;
  isDefault?: boolean | undefined;
}

/** Vérifie qu'un snapshot est utilisable par l'agence (le sien ou un modèle). */
export async function assertSnapshotUsableByAgency(agencyId: string, snapshotId: string) {
  const snap = await prisma.accountSnapshot.findFirst({
    where: { id: snapshotId, OR: [{ agencyId }, { category: 'TEMPLATE' }] },
    select: { id: true },
  });
  if (!snap) throw new Error('Snapshot introuvable dans votre agence.');
}

export async function updateSaasPlan(
  agencyId: string,
  planId: string,
  payload: SaasPlanUpdatePayload,
) {
  if (payload.snapshotId) await assertSnapshotUsableByAgency(agencyId, payload.snapshotId);

  const data: Prisma.SaasPlanUncheckedUpdateManyInput = {};
  for (const [key, value] of Object.entries(payload)) {
    if (value !== undefined) (data as Record<string, unknown>)[key] = value;
  }

  // Isolation : l'offre doit appartenir à l'agence appelante.
  const result = await prisma.saasPlan.updateMany({
    where: { id: planId, agencyId },
    data,
  });
  if (result.count === 0) throw new Error('Offre introuvable dans votre agence.');
  return prisma.saasPlan.findFirst({ where: { id: planId, agencyId } });
}

export async function deleteSaasPlan(agencyId: string, planId: string) {
  // Isolation : on ne supprime que les offres de sa propre agence.
  const result = await prisma.saasPlan.deleteMany({
    where: { id: planId, agencyId },
  });
  if (result.count === 0) throw new Error('Offre introuvable dans votre agence.');
  return result;
}

// ============================================================================
// 6. RESELLING & REBILLING CONFIGS
// ============================================================================

export const RESELLING_SERVICES = [
  { key: 'WHATSAPP', name: 'WhatsApp Business API', wholesale: 10, unit: 'par message' },
  {
    key: 'PROSPECTING',
    name: 'Génération de Leads & B2B Search',
    wholesale: 50,
    unit: 'par lead enrichi',
  },
  {
    key: 'BRANDED_APP',
    name: 'Application Mobile Marque Blanche',
    wholesale: 15000,
    unit: 'par mois',
  },
  { key: 'LISTINGS', name: 'Gestion des Annuaires & Avis', wholesale: 25000, unit: 'par mois' },
  { key: 'WORDPRESS', name: 'Hébergement WordPress Infogéré', wholesale: 10000, unit: 'par site' },
  { key: 'AI_EMPLOYEE', name: 'Agents Conversationnels IA', wholesale: 20000, unit: 'par agent' },
  { key: 'SEO', name: 'Suivi de Positionnement SEO Local', wholesale: 15000, unit: 'par mois' },
  {
    key: 'WORKFLOW_PRO',
    name: 'Moteur d’Automatisations Avancé',
    wholesale: 5000,
    unit: 'par mois',
  },
  {
    key: 'DEDICATED_IP',
    name: 'IP Dédiée Email Délivrabilité',
    wholesale: 25000,
    unit: 'par mois',
  },
  {
    key: 'AD_MANAGER',
    name: 'Gestionnaire Multi-Ads Automatisé',
    wholesale: 30000,
    unit: 'par mois',
  },
];

export async function getAgencyResellingConfigs(agencyId: string, organizationId?: string) {
  const configs = await prisma.resellingConfig.findMany({
    where: {
      agencyId,
      organizationId: organizationId || null,
    },
  });

  const configMap = new Map(configs.map((c) => [c.serviceKey, c]));

  return RESELLING_SERVICES.map((srv) => {
    const existing = configMap.get(srv.key);
    return {
      serviceKey: srv.key,
      name: srv.name,
      unit: srv.unit,
      wholesalePriceCents: existing?.wholesalePriceCents ?? srv.wholesale,
      resellPriceCents: existing?.resellPriceCents ?? Math.round(srv.wholesale * 2),
      markupMultiplier: existing?.markupMultiplier ?? 2.0,
      enabled: existing?.enabled ?? true,
      bundleInSaas: existing?.bundleInSaas ?? false,
    };
  });
}

export async function updateAgencyResellingConfigs(
  agencyId: string,
  organizationId: string | null,
  configs: Array<{
    serviceKey: string;
    enabled: boolean;
    wholesalePriceCents: number;
    resellPriceCents: number;
    markupMultiplier: number;
    bundleInSaas: boolean;
  }>,
) {
  const results = [];
  for (const c of configs) {
    const res = await prisma.resellingConfig.upsert({
      where: {
        agencyId_organizationId_serviceKey: {
          agencyId,
          // Prisma typing requires a string in the compound key, but the
          // underlying column is nullable — `null` reaches the DB intact,
          // matching the row when the config is agency-wide (no org).
          organizationId: organizationId ?? (null as unknown as string),
          serviceKey: c.serviceKey,
        },
      },
      update: {
        enabled: c.enabled,
        wholesalePriceCents: c.wholesalePriceCents,
        resellPriceCents: c.resellPriceCents,
        markupMultiplier: c.markupMultiplier,
        bundleInSaas: c.bundleInSaas,
      },
      create: {
        agencyId,
        organizationId: organizationId || null,
        serviceKey: c.serviceKey,
        enabled: c.enabled,
        wholesalePriceCents: c.wholesalePriceCents,
        resellPriceCents: c.resellPriceCents,
        markupMultiplier: c.markupMultiplier,
        bundleInSaas: c.bundleInSaas,
      },
    });
    results.push(res);
  }
  return results;
}

// ============================================================================
// 7. PROSPECTING & MARKETING AUDIT
// ============================================================================

export async function listProspectAccounts(agencyId: string, search?: string) {
  const where: Prisma.ProspectAccountWhereInput = { agencyId };
  if (search && search.trim()) {
    where.OR = [
      { businessName: { contains: search.trim(), mode: 'insensitive' } },
      { email: { contains: search.trim(), mode: 'insensitive' } },
      { city: { contains: search.trim(), mode: 'insensitive' } },
    ];
  }

  return prisma.prospectAccount.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      auditReports: {
        orderBy: { generatedAt: 'desc' },
        take: 1,
      },
    },
  });
}

export async function createProspectAccount(
  agencyId: string,
  payload: {
    businessName: string;
    contactFirstName?: string | undefined;
    contactLastName?: string | undefined;
    email?: string | undefined;
    phone?: string | undefined;
    address?: string | undefined;
    city?: string | undefined;
    country?: string | undefined;
    website?: string | undefined;
  },
) {
  const prospect = await prisma.prospectAccount.create({
    data: {
      agencyId,
      businessName: payload.businessName,
      contactFirstName: payload.contactFirstName || null,
      contactLastName: payload.contactLastName || null,
      email: payload.email || null,
      phone: payload.phone || null,
      address: payload.address || null,
      city: payload.city || 'Abidjan',
      country: payload.country || 'Côte d’Ivoire',
      website: payload.website || null,
      status: 'OPEN',
      conversionScore: Math.floor(Math.random() * 30) + 55, // 55 - 85%
      isPremium: true,
    },
  });

  // Automatically generate marketing audit report
  await generateMarketingAuditReport(agencyId, prospect.id, payload.website);

  return prospect;
}

export async function generateMarketingAuditReport(
  agencyId: string,
  prospectId: string,
  _websiteUrl?: string,
) {
  const prospect = await prisma.prospectAccount.findFirst({
    where: { id: prospectId, agencyId },
  });
  if (!prospect) throw new Error('Prospect introuvable');

  const shareToken = crypto.randomBytes(16).toString('hex');

  const auditReport = await prisma.marketingAuditReport.create({
    data: {
      prospectId,
      onlineHealthScore: Math.floor(Math.random() * 25) + 65, // 65 - 90
      checks: {
        gbpClaimed: true,
        chatWidgetInstalled: false,
        smsEnabledNumber: true,
        wordpressOptimized: true,
        reviewRepliesRate: '45%',
      },
      localSeoGrid: {
        keyword: 'Agence Marketing ' + prospect.city,
        averageRank: 3.4,
        topRankCoordinates: '5.3599, -4.0083',
      },
      competitors: [
        { name: 'Concurrent Alpha', rating: 4.8, reviewsCount: 142 },
        { name: 'Concurrent Beta', rating: 4.6, reviewsCount: 98 },
        { name: 'Concurrent Gamma', rating: 4.2, reviewsCount: 31 },
      ],
      onlineListings: [
        { directory: 'Google Business Profile', status: 'TROUVÉ', accuracy: '100%' },
        { directory: 'Facebook Pages', status: 'TROUVÉ', accuracy: '95%' },
        { directory: 'Bing Places', status: 'ABSENT', accuracy: '0%' },
        { directory: 'Yelp Entreprises', status: 'ABSENT', accuracy: '0%' },
        { directory: 'Pages Jaunes CI', status: 'TROUVÉ', accuracy: '80%' },
      ],
      pageSpeedMobile: { score: 68, fcp: '1.8s', lcp: '2.9s' },
      pageSpeedDesktop: { score: 89, fcp: '0.9s', lcp: '1.4s' },
      coreWebVitals: { lcp: '2.4s', fid: '18ms', cls: '0.04', status: 'GOOD' },
      pageHealth: { ssl: true, responsive: true, openGraph: true },
      shareToken,
    },
  });

  return auditReport;
}

export async function convertProspectToSubAccount(
  agencyId: string,
  userId: string,
  prospectId: string,
) {
  const prospect = await prisma.prospectAccount.findFirst({
    where: { id: prospectId, agencyId },
  });
  if (!prospect) throw new Error('Prospect introuvable');

  // Create real sub-account
  const subAccount = await createAgencySubAccount(agencyId, userId, {
    name: prospect.businessName,
    phone: prospect.phone || undefined,
    website: prospect.website || undefined,
    address: prospect.address || undefined,
    city: prospect.city || 'Abidjan',
    country: prospect.country || 'Côte d’Ivoire',
    accountType: 'CLIENT',
    billingMode: 'REGULAR',
    includeSampleData: false,
  });

  // Update prospect status
  await prisma.prospectAccount.update({
    where: { id: prospectId },
    data: {
      status: 'CLOSED_WON',
      convertedOrganizationId: subAccount.id,
    },
  });

  return subAccount;
}

// ============================================================================
// 8. MARKETPLACE APPS
// ============================================================================

export const DEFAULT_MARKETPLACE_APPS = [
  {
    name: 'WhatsApp Cloud API Pro',
    slug: 'whatsapp-cloud-api',
    description:
      'Messagerie instantanée bidirectionnelle, relances automatiques et campagnes broadcast sécurisées.',
    category: 'Communication',
    collection: 'Populaire',
    developerPriceCents: 0,
    rating: 4.9,
    reviewsCount: 84,
  },
  {
    name: 'SyncroBot AI Employee',
    slug: 'syncrobot-ai-employee',
    description:
      'Agent IA autonome capable de répondre aux prospects, qualifier les besoins et réserver les rendez-vous 24/7.',
    category: 'Intelligence Artificielle',
    collection: 'Essentiel',
    developerPriceCents: 15000,
    rating: 5.0,
    reviewsCount: 112,
  },
  {
    name: 'Google Business Profile Sync',
    slug: 'google-business-sync',
    description:
      'Synchronisation instantanée des avis, messages, horaires et publications sur Google Maps.',
    category: 'SEO & Visibilité',
    collection: 'Essentiel',
    developerPriceCents: 0,
    rating: 4.8,
    reviewsCount: 67,
  },
  {
    name: 'Wave & Orange Money Checkout',
    slug: 'mobile-money-africa',
    description:
      'Paiements directs en XOF, GNF et FCFA sans carte bancaire avec réconciliation automatique.',
    category: 'Paiements',
    collection: 'Populaire',
    developerPriceCents: 5000,
    rating: 4.9,
    reviewsCount: 95,
  },
];

export async function getMarketplaceCatalog(agencyId: string) {
  // Ensure default apps exist
  for (const app of DEFAULT_MARKETPLACE_APPS) {
    await prisma.marketplaceApp.upsert({
      where: { slug: app.slug },
      update: {},
      create: app,
    });
  }

  const apps = await prisma.marketplaceApp.findMany({
    orderBy: { rating: 'desc' },
    include: {
      installedApps: {
        where: { agencyId },
      },
    },
  });

  return apps.map((app) => ({
    ...app,
    isInstalled: app.installedApps.length > 0,
  }));
}

export async function installMarketplaceApp(
  agencyId: string,
  appId: string,
  organizationId?: string,
  resellPriceCents?: number,
) {
  return prisma.installedApp.upsert({
    where: {
      appId_agencyId_organizationId: {
        appId,
        agencyId,
        // Nullable column; Prisma's compound-key type expects a string so
        // we reinterpret null to satisfy the shape without changing the SQL.
        organizationId: organizationId ?? (null as unknown as string),
      },
    },
    update: {
      status: 'ACTIVE',
      resellPriceCents: resellPriceCents ?? null,
    },
    create: {
      appId,
      agencyId,
      organizationId: organizationId || null,
      status: 'ACTIVE',
      resellPriceCents: resellPriceCents ?? null,
    },
  });
}

// ============================================================================
// 9. SETTINGS & TEAM (MY STAFF)
// ============================================================================

export async function getAgencySettings(agencyId: string) {
  const agency = await prisma.agency.findUnique({
    where: { id: agencyId },
  });
  if (!agency) throw new Error('Agence introuvable');
  return agency;
}

/**
 * Champs de l'agence modifiables depuis les paramètres. Tout le reste (ownerId,
 * slug, relations comme `organizations`, ...) est ignoré : sans cette liste
 * blanche, un PATCH pouvait rattacher l'organisation d'un autre client à son agence.
 */
const AGENCY_SETTINGS_STRING_FIELDS = [
  'name',
  'logoUrl',
  'whiteLabelDomain',
  'apiDomain',
  'privacyPolicyUrl',
  'termsUrl',
  'mobileAppMode',
  'mobileIconLightUrl',
  'mobileIconDarkUrl',
] as const;
const AGENCY_SETTINGS_BOOLEAN_FIELDS = [
  'enhancedSecurity',
  'supportAccessEnabled',
  'showMobileDownloadLink',
  'stripeConnected',
  'saspayConnected',
] as const;

export function pickAgencySettings(payload: unknown): Prisma.AgencyUpdateInput {
  const input = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  const data: Record<string, unknown> = {};
  for (const key of AGENCY_SETTINGS_STRING_FIELDS) {
    const value = input[key];
    if (
      typeof value === 'string' ||
      (value === null && key !== 'name' && key !== 'mobileAppMode')
    ) {
      data[key] = value;
    }
  }
  for (const key of AGENCY_SETTINGS_BOOLEAN_FIELDS) {
    if (typeof input[key] === 'boolean') data[key] = input[key];
  }
  const timeout = input.sessionTimeoutMinutes;
  if (
    timeout === null ||
    (typeof timeout === 'number' && Number.isInteger(timeout) && timeout > 0)
  ) {
    data.sessionTimeoutMinutes = timeout;
  }
  return data as Prisma.AgencyUpdateInput;
}

export async function updateAgencySettings(agencyId: string, payload: unknown) {
  return prisma.agency.update({
    where: { id: agencyId },
    data: pickAgencySettings(payload),
  });
}

export async function getAgencyTeam(agencyId: string) {
  // Find organizations attached to agency
  const agencyOrgs = await prisma.organization.findMany({
    where: { agencyId },
    select: { id: true },
  });
  const orgIds = agencyOrgs.map((o) => o.id);

  const members = await prisma.organizationMember.findMany({
    where: {
      organizationId: { in: orgIds },
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
          role: true,
        },
      },
    },
    distinct: ['userId'],
  });

  return members.map((m) => ({
    id: m.id,
    userId: m.user.id,
    name: m.user.name || 'Membre Équipe',
    email: m.user.email,
    avatarUrl: m.user.avatarUrl,
    role: m.role, // OWNER | ADMIN | MEMBER
    createdAt: m.createdAt,
  }));
}

// ============================================================================
// 10. IDEAS & ROADMAP
// ============================================================================

export async function listFeatureIdeas(board?: string, status?: string) {
  const where: Prisma.FeatureIdeaWhereInput = {};
  if (board && board !== 'ALL') where.board = board;
  if (status && status !== 'ALL') where.status = status;

  return prisma.featureIdea.findMany({
    where,
    orderBy: [{ votesCount: 'desc' }, { createdAt: 'desc' }],
    include: {
      author: { select: { name: true, email: true } },
      _count: { select: { votes: true } },
    },
  });
}

export async function createFeatureIdea(
  userId: string,
  payload: { board: string; title: string; details: string },
) {
  return prisma.featureIdea.create({
    data: {
      authorId: userId,
      board: payload.board,
      title: payload.title,
      details: payload.details,
      status: 'UNDER_REVIEW',
      votesCount: 1,
      votes: {
        create: {
          userId,
        },
      },
    },
  });
}

export async function toggleIdeaVote(userId: string, ideaId: string) {
  const existing = await prisma.featureVote.findUnique({
    where: {
      ideaId_userId: { ideaId, userId },
    },
  });

  if (existing) {
    await prisma.featureVote.delete({
      where: { id: existing.id },
    });
    const updated = await prisma.featureIdea.update({
      where: { id: ideaId },
      data: { votesCount: { decrement: 1 } },
    });
    return { voted: false, votesCount: updated.votesCount };
  } else {
    await prisma.featureVote.create({
      data: { ideaId, userId },
    });
    const updated = await prisma.featureIdea.update({
      where: { id: ideaId },
      data: { votesCount: { increment: 1 } },
    });
    return { voted: true, votesCount: updated.votesCount };
  }
}
