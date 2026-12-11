import 'server-only';

import { prisma } from '@/lib/server/prisma';
import { userHasOrgAccess } from './auth';

// ─────────────────────────────────────────────────────────────────────────────
// 1. APP MARKETPLACE SERVICE
// ─────────────────────────────────────────────────────────────────────────────

export interface GetMarketplaceAppsInput {
  tab?: 'ALL' | 'INSTALLED' | undefined;
  category?: string | undefined;
  search?: string | undefined;
  page?: number | undefined;
  limit?: number | undefined;
  agencyId?: string | null | undefined;
  organizationId?: string | null | undefined;
}

export async function getMarketplaceAppsList(input: GetMarketplaceAppsInput) {
  const page = Math.max(1, input.page || 1);
  const limit = Math.max(1, Math.min(100, input.limit || 12));
  const skip = (page - 1) * limit;

  // Resolve installed apps for caller
  let installedAppIds: string[] = [];
  if (input.agencyId || input.organizationId) {
    const installed = await prisma.installedMarketplaceApp.findMany({
      where: {
        status: 'ACTIVE',
        OR: [
          ...(input.agencyId ? [{ agencyId: input.agencyId }] : []),
          ...(input.organizationId ? [{ organizationId: input.organizationId }] : []),
        ],
      },
      select: { appId: true },
    });
    installedAppIds = installed.map((i) => i.appId);
  }

  const whereClause: any = { isActive: true };

  if (input.category && input.category !== 'ALL') {
    whereClause.category = input.category;
  }

  if (input.search && input.search.trim()) {
    const q = input.search.trim();
    whereClause.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { tagline: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
      { developerName: { contains: q, mode: 'insensitive' } },
    ];
  }

  if (input.tab === 'INSTALLED') {
    whereClause.id = { in: installedAppIds };
  }

  const [apps, totalCount, allActiveCount] = await Promise.all([
    prisma.marketplaceApp.findMany({
      where: whereClause,
      orderBy: [{ rating: 'desc' }, { reviewsCount: 'desc' }, { createdAt: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.marketplaceApp.count({ where: whereClause }),
    prisma.marketplaceApp.count({ where: { isActive: true } }),
  ]);

  // Aggregate category counts
  const categoryGroup = await prisma.marketplaceApp.groupBy({
    by: ['category'],
    where: { isActive: true },
    _count: { id: true },
  });

  const categories = categoryGroup.map((c) => ({
    category: c.category,
    count: c._count.id,
  }));

  const items = apps.map((app) => ({
    ...app,
    isInstalled: installedAppIds.includes(app.id),
  }));

  return {
    apps: items,
    pagination: {
      total: totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit) || 1,
    },
    counts: {
      total: allActiveCount,
      installed: installedAppIds.length,
    },
    categories,
  };
}

export async function getMarketplaceAppBySlug(
  slug: string,
  caller: { agencyId?: string | null; organizationId?: string | null },
) {
  const app = await prisma.marketplaceApp.findUnique({
    where: { slug },
  });

  if (!app) {
    throw new Error('Application introuvable dans le catalogue Marketplace.');
  }

  let installation = null;
  if (caller.agencyId || caller.organizationId) {
    installation = await prisma.installedMarketplaceApp.findFirst({
      where: {
        appId: app.id,
        status: 'ACTIVE',
        OR: [
          ...(caller.agencyId ? [{ agencyId: caller.agencyId }] : []),
          ...(caller.organizationId ? [{ organizationId: caller.organizationId }] : []),
        ],
      },
    });
  }

  return {
    ...app,
    isInstalled: Boolean(installation),
    installation,
  };
}

export async function installMarketplaceApp(
  slug: string,
  caller: {
    agencyId?: string | null | undefined;
    organizationId?: string | null | undefined;
    userId: string;
    config?: any;
    resellPriceCents?: number | null | undefined;
    validateOrgAccess?: boolean;
  },
) {
  const app = await prisma.marketplaceApp.findUnique({
    where: { slug },
  });

  if (!app) {
    throw new Error('Application introuvable.');
  }

  // Check distribution type permissions
  if (app.distributionType === 'AGENCY_ONLY' && !caller.agencyId) {
    throw new Error('Cette application est exclusivement réservée aux comptes Agence.');
  }

  // Defense-in-depth: validation stricte de l'accès à l'organisation si activée
  if (caller.validateOrgAccess && caller.organizationId && caller.userId) {
    const hasAccess = await userHasOrgAccess(caller.userId, caller.organizationId);
    if (!hasAccess) {
      throw new Error(
        'ACCES_INTERDIT: Vous ne disposez pas des droits nécessaires sur cette organisation.',
      );
    }
  }

  const existing = await prisma.installedMarketplaceApp.findFirst({
    where: {
      appId: app.id,
      agencyId: caller.agencyId || null,
      organizationId: caller.organizationId || null,
    },
  });

  if (existing) {
    return prisma.installedMarketplaceApp.update({
      where: { id: existing.id },
      data: {
        status: 'ACTIVE',
        config: caller.config ?? existing.config,
        resellPriceCents: caller.resellPriceCents ?? existing.resellPriceCents,
        installedAt: new Date(),
      },
    });
  }

  return prisma.installedMarketplaceApp.create({
    data: {
      appId: app.id,
      agencyId: caller.agencyId || null,
      organizationId: caller.organizationId || null,
      installedByUserId: caller.userId,
      status: 'ACTIVE',
      config: caller.config || null,
      resellPriceCents: caller.resellPriceCents || null,
    },
  });
}

export async function uninstallMarketplaceApp(
  slug: string,
  caller: {
    agencyId?: string | null;
    organizationId?: string | null;
    userId?: string | null;
    validateOrgAccess?: boolean;
  },
) {
  const app = await prisma.marketplaceApp.findUnique({
    where: { slug },
  });

  if (!app) {
    throw new Error('Application introuvable.');
  }

  // Defense-in-depth: validation stricte de l'accès à l'organisation si activée
  if (caller.validateOrgAccess && caller.organizationId && caller.userId) {
    const hasAccess = await userHasOrgAccess(caller.userId, caller.organizationId);
    if (!hasAccess) {
      throw new Error(
        'ACCES_INTERDIT: Vous ne disposez pas des droits nécessaires sur cette organisation.',
      );
    }
  }

  const existing = await prisma.installedMarketplaceApp.findFirst({
    where: {
      appId: app.id,
      agencyId: caller.agencyId || null,
      organizationId: caller.organizationId || null,
    },
  });

  if (!existing) {
    return { success: true, message: 'Application non installée.' };
  }

  await prisma.installedMarketplaceApp.delete({
    where: { id: existing.id },
  });

  return { success: true, message: 'Application désinstallée avec succès.' };
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. AGENCY SERVICE OFFERS & ORDERS
// ─────────────────────────────────────────────────────────────────────────────

export async function getAgencyServiceOffers() {
  const offers = await prisma.agencyServiceOffer.findMany({
    where: { isActive: true },
    orderBy: [{ category: 'asc' }, { priceCents: 'asc' }],
  });

  return {
    setupServices: offers.filter((o) => o.category === 'SETUP_SERVICES'),
    whiteLabelMobile: offers.filter((o) => o.category === 'WHITELABEL_MOBILE'),
    aiAgentsPlatform: offers.filter((o) => o.category === 'AI_AGENTS_PLATFORM'),
    allOffers: offers,
  };
}

export interface CreateServiceOrderInput {
  offerId?: string | null | undefined;
  contactName: string;
  contactEmail: string;
  contactPhone?: string | null | undefined;
  notes?: string | null | undefined;
}

export async function createServiceOrderRequest(agencyId: string, input: CreateServiceOrderInput) {
  if (!input.contactName || !input.contactEmail) {
    throw new Error('Nom et email de contact requis.');
  }

  return prisma.serviceOrderRequest.create({
    data: {
      agencyId,
      offerId: input.offerId || null,
      contactName: input.contactName.trim(),
      contactEmail: input.contactEmail.trim(),
      contactPhone: input.contactPhone?.trim() || null,
      notes: input.notes?.trim() || null,
      status: 'PENDING',
    },
    include: {
      offer: true,
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. TEMPLATE LIBRARY
// ─────────────────────────────────────────────────────────────────────────────

export interface GetTemplatesInput {
  assetType?: string | undefined;
  scope?: 'ALL' | 'MINE' | undefined;
  category?: string | undefined;
  search?: string | undefined;
  agencyId?: string | null | undefined;
}

export async function getTemplateLibraryItems(input: GetTemplatesInput) {
  const whereClause: any = {};

  if (input.assetType && input.assetType !== 'ALL') {
    whereClause.assetType = input.assetType;
  }

  if (input.scope === 'MINE' && input.agencyId) {
    whereClause.agencyId = input.agencyId;
  } else if (input.scope !== 'MINE') {
    // Show system templates (null agencyId) + agency's own templates
    if (input.agencyId) {
      whereClause.OR = [{ agencyId: null }, { agencyId: input.agencyId }];
    } else {
      whereClause.agencyId = null;
    }
  }

  if (input.category && input.category !== 'ALL') {
    whereClause.category = input.category;
  }

  if (input.search && input.search.trim()) {
    const q = input.search.trim();
    whereClause.AND = [
      {
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { category: { contains: q, mode: 'insensitive' } },
        ],
      },
    ];
  }

  const items = await prisma.templateLibraryItem.findMany({
    where: whereClause,
    orderBy: [{ createdAt: 'desc' }],
  });

  // Group counts by assetType
  const assetTypes = ['FUNNEL', 'WEBSITE', 'EMAIL', 'SOCIAL_PLANNER', 'FORM', 'SURVEY'];
  const countByType: Record<string, number> = {};
  for (const at of assetTypes) {
    countByType[at] = await prisma.templateLibraryItem.count({
      where: {
        assetType: at,
        ...(input.agencyId
          ? { OR: [{ agencyId: null }, { agencyId: input.agencyId }] }
          : { agencyId: null }),
      },
    });
  }

  return {
    templates: items,
    countByType,
    total: items.length,
  };
}

export interface CreateTemplateInput {
  assetType: 'FUNNEL' | 'WEBSITE' | 'EMAIL' | 'SOCIAL_PLANNER' | 'FORM' | 'SURVEY';
  title: string;
  category: string;
  subType?: string | null | undefined;
  thumbnailUrl?: string | null | undefined;
  status?: 'PUBLISHED' | 'DRAFT' | undefined;
  payload?: any;
}

export async function createTemplateLibraryItem(agencyId: string, input: CreateTemplateInput) {
  if (!input.title || !input.assetType) {
    throw new Error('Titre et type de modèle requis.');
  }

  return prisma.templateLibraryItem.create({
    data: {
      agencyId,
      assetType: input.assetType,
      title: input.title.trim(),
      category: input.category?.trim() || 'Général',
      subType: input.subType?.trim() || null,
      thumbnailUrl: input.thumbnailUrl?.trim() || null,
      status: input.status || 'DRAFT',
      payload: input.payload || null,
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. PARTNERS DIRECTORY & JOBS
// ─────────────────────────────────────────────────────────────────────────────

export interface GetPartnersInput {
  tier?: string | undefined;
  industry?: string | undefined;
  search?: string | undefined;
}

export async function getPartnerProfiles(input: GetPartnersInput) {
  const whereClause: any = { isActive: true };

  if (input.tier && input.tier !== 'ALL') {
    whereClause.tier = input.tier;
  }

  if (input.industry && input.industry !== 'ALL') {
    whereClause.industries = { has: input.industry };
  }

  if (input.search && input.search.trim()) {
    const q = input.search.trim();
    whereClause.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { bio: { contains: q, mode: 'insensitive' } },
    ];
  }

  const partners = await prisma.partnerProfile.findMany({
    where: whereClause,
    orderBy: [{ rating: 'desc' }, { completedJobsCount: 'desc' }],
  });

  return {
    partners,
    total: partners.length,
  };
}

export interface CreatePartnerJobInput {
  partnerId?: string | null | undefined;
  title: string;
  description: string;
  budget?: string | null | undefined;
  timeline?: string | null | undefined;
}

export async function createPartnerJobRequest(agencyId: string, input: CreatePartnerJobInput) {
  if (!input.title || !input.description) {
    throw new Error('Titre et description de la mission requis.');
  }

  return prisma.partnerJobRequest.create({
    data: {
      agencyId,
      partnerId: input.partnerId || null,
      title: input.title.trim(),
      description: input.description.trim(),
      budget: input.budget?.trim() || null,
      timeline: input.timeline?.trim() || null,
      status: 'OPEN',
    },
    include: {
      partner: true,
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. IDEAS & ROADMAP BOARDS
// ─────────────────────────────────────────────────────────────────────────────

export interface GetIdeasInput {
  boardKey?: string | undefined;
  status?: string | undefined;
  sort?: 'TRENDING' | 'NEWEST' | 'TOP' | undefined;
  userId?: string | undefined;
}

export async function getIdeaBoardsAndPosts(input: GetIdeasInput) {
  const boards = await prisma.ideaBoard.findMany({
    orderBy: { name: 'asc' },
  });

  const whereClause: any = {};
  if (input.boardKey && input.boardKey !== 'ALL') {
    whereClause.boardKey = input.boardKey;
  }
  if (input.status && input.status !== 'ALL') {
    whereClause.status = input.status;
  }

  let orderBy: any = [{ votesCount: 'desc' }, { createdAt: 'desc' }];
  if (input.sort === 'NEWEST') {
    orderBy = [{ createdAt: 'desc' }];
  } else if (input.sort === 'TOP') {
    orderBy = [{ votesCount: 'desc' }];
  }

  const posts = await prisma.ideaPost.findMany({
    where: whereClause,
    orderBy,
    include: {
      board: true,
      votes: input.userId
        ? {
            where: { userId: input.userId },
            select: { id: true },
          }
        : false,
    },
  });

  // Calculate Kanban columns for Roadmap
  const allPostsForRoadmap = await prisma.ideaPost.findMany({
    where: {
      status: { in: ['PLANNED', 'IN_PROGRESS', 'COMPLETE'] },
    },
    include: {
      board: true,
      votes: input.userId
        ? {
            where: { userId: input.userId },
            select: { id: true },
          }
        : false,
    },
    orderBy: { votesCount: 'desc' },
  });

  const roadmapKanban = {
    PLANNED: allPostsForRoadmap
      .filter((p) => p.status === 'PLANNED')
      .map((p) => ({ ...p, userVoted: Boolean((p as any).votes?.length) })),
    IN_PROGRESS: allPostsForRoadmap
      .filter((p) => p.status === 'IN_PROGRESS')
      .map((p) => ({ ...p, userVoted: Boolean((p as any).votes?.length) })),
    COMPLETE: allPostsForRoadmap
      .filter((p) => p.status === 'COMPLETE')
      .map((p) => ({ ...p, userVoted: Boolean((p as any).votes?.length) })),
  };

  const formattedPosts = posts.map((p) => ({
    ...p,
    userVoted: Boolean((p as any).votes?.length),
  }));

  return {
    boards,
    posts: formattedPosts,
    roadmapKanban,
    totalPosts: posts.length,
  };
}

export interface CreateIdeaPostInput {
  boardKey: string;
  title: string;
  details: string;
}

export async function createIdeaPost(authorId: string, input: CreateIdeaPostInput) {
  if (!input.boardKey || !input.title || !input.details) {
    throw new Error('Tableau, titre et détails requis.');
  }

  const board = await prisma.ideaBoard.findUnique({
    where: { key: input.boardKey },
  });

  if (!board) {
    throw new Error('Tableau d’idées introuvable.');
  }

  const post = await prisma.ideaPost.create({
    data: {
      boardKey: input.boardKey,
      title: input.title.trim(),
      details: input.details.trim(),
      authorId,
      status: 'UNDER_REVIEW',
      votesCount: 1,
    },
  });

  // Initial author vote
  await prisma.ideaVote.create({
    data: {
      postId: post.id,
      userId: authorId,
    },
  });

  // Increment board count
  await prisma.ideaBoard.update({
    where: { key: input.boardKey },
    data: { postsCount: { increment: 1 } },
  });

  return post;
}

export async function toggleIdeaVote(postId: string, userId: string) {
  const existingVote = await prisma.ideaVote.findUnique({
    where: {
      postId_userId: {
        postId,
        userId,
      },
    },
  });

  if (existingVote) {
    // Remove vote
    await prisma.ideaVote.delete({
      where: { id: existingVote.id },
    });

    const updatedPost = await prisma.ideaPost.update({
      where: { id: postId },
      data: {
        votesCount: { decrement: 1 },
      },
    });

    return {
      voted: false,
      votesCount: Math.max(0, updatedPost.votesCount),
    };
  }

  // Add vote
  await prisma.ideaVote.create({
    data: {
      postId,
      userId,
    },
  });

  const updatedPost = await prisma.ideaPost.update({
    where: { id: postId },
    data: {
      votesCount: { increment: 1 },
    },
  });

  return {
    voted: true,
    votesCount: updatedPost.votesCount,
  };
}
