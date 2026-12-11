import { prisma } from '@/lib/server/prisma';

export type GovernanceAction = 'PROJECT_CREATE' | 'AI_GENERATION' | 'PAGE_PUBLISH' | 'DOMAIN_ADD';

export interface PlanQuotaDefinition {
  planKey: string;
  label: string;
  monthlyCredits: number;
  maxProjects: number;
  maxPublishedPages: number;
  maxCustomDomains: number;
  maxStorageMb: number;
  maxCollaborators: number;
  isAiStudioIncluded: boolean;
}

export const DEFAULT_PLAN_QUOTAS: Record<string, PlanQuotaDefinition> = {
  FREE: {
    planKey: 'FREE',
    label: 'Gratuit Découverte',
    monthlyCredits: 50,
    maxProjects: 1,
    maxPublishedPages: 1,
    maxCustomDomains: 0,
    maxStorageMb: 100,
    maxCollaborators: 1,
    isAiStudioIncluded: true,
  },
  STARTER: {
    planKey: 'STARTER',
    label: 'Démarrage Commercial',
    monthlyCredits: 200,
    maxProjects: 3,
    maxPublishedPages: 5,
    maxCustomDomains: 1,
    maxStorageMb: 500,
    maxCollaborators: 2,
    isAiStudioIncluded: true,
  },
  PRO: {
    planKey: 'PRO',
    label: 'Professionnel & Croissance',
    monthlyCredits: 1000,
    maxProjects: 15,
    maxPublishedPages: 30,
    maxCustomDomains: 5,
    maxStorageMb: 2500,
    maxCollaborators: 5,
    isAiStudioIncluded: true,
  },
  AGENCY: {
    planKey: 'AGENCY',
    label: 'Agence & Échelle',
    monthlyCredits: 5000,
    maxProjects: 100,
    maxPublishedPages: 250,
    maxCustomDomains: 25,
    maxStorageMb: 10000,
    maxCollaborators: 25,
    isAiStudioIncluded: true,
  },
};

export function getCurrentMonthKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/**
 * Assure la présence de la configuration globale singleton
 */
export async function getOrCreateGlobalConfig() {
  let config = await prisma.aIStudioGlobalConfig.findFirst({
    orderBy: { createdAt: 'asc' },
  });

  if (!config) {
    config = await prisma.aIStudioGlobalConfig.create({
      data: {
        isEnabled: true,
        defaultProvider: 'OPENROUTER',
        defaultModel: 'mistralai/mistral-large-2407',
        providersConfigJson: {
          OPENROUTER: {
            enabled: true,
            models: [
              'mistralai/mistral-large-2407',
              'deepseek/deepseek-chat',
              'anthropic/claude-3.5-sonnet',
            ],
            creditWeights: {
              PLAN: 1,
              GENERATE: 3,
              EDIT: 1,
              CODE_ASSIST: 1,
            },
            costPer1kTokensUsd: 0.002,
          },
          GEMINI: {
            enabled: false,
            models: ['gemini-1.5-pro', 'gemini-1.5-flash'],
            creditWeights: { PLAN: 1, GENERATE: 2, EDIT: 1, CODE_ASSIST: 1 },
            costPer1kTokensUsd: 0.0015,
          },
          ANTHROPIC: {
            enabled: false,
            models: ['claude-3-5-sonnet-20241022'],
            creditWeights: { PLAN: 1, GENERATE: 3, EDIT: 1, CODE_ASSIST: 1 },
            costPer1kTokensUsd: 0.003,
          },
          OPENAI: {
            enabled: false,
            models: ['gpt-4o', 'gpt-4o-mini'],
            creditWeights: { PLAN: 1, GENERATE: 3, EDIT: 1, CODE_ASSIST: 1 },
            costPer1kTokensUsd: 0.0025,
          },
        },
        resourceLimitsJson: {
          maxFileSizeKb: 5120,
          maxPagesPerProject: 25,
          rateLimitRpm: 60,
        },
      },
    });
  }

  return config;
}

/**
 * Assure la présence des forfaits initiaux dans AIStudioPlanQuota
 */
export async function ensurePlanQuotasSeeded() {
  for (const [key, def] of Object.entries(DEFAULT_PLAN_QUOTAS)) {
    await prisma.aIStudioPlanQuota.upsert({
      where: { planKey: key },
      update: {},
      create: {
        planKey: def.planKey,
        label: def.label,
        monthlyCredits: def.monthlyCredits,
        maxProjects: def.maxProjects,
        maxPublishedPages: def.maxPublishedPages,
        maxCustomDomains: def.maxCustomDomains,
        maxStorageMb: def.maxStorageMb,
        maxCollaborators: def.maxCollaborators,
        isAiStudioIncluded: def.isAiStudioIncluded,
      },
    });
  }
}

export interface QuotaCheckResult {
  allowed: boolean;
  code?: 'STUDIO_DISABLED' | 'TENANT_SUSPENDED' | 'QUOTA_EXCEEDED' | string;
  errorCode?: string;
  reason?: string;
  limit?: number;
  current?: number;
  remainingCredits?: number;
}

/**
 * Vérificateur centralisé de quotas et gouvernance avant action critique
 */
export async function checkTenantQuota(params: {
  organizationId: string;
  action: GovernanceAction;
  estimatedCredits?: number;
}): Promise<QuotaCheckResult> {
  const { organizationId, action, estimatedCredits = 1 } = params;

  // 1. Vérification Activation Globale AI Studio
  const globalConfig = await getOrCreateGlobalConfig();
  if (globalConfig.isEnabled === false || (globalConfig as any).isGlobalEnabled === false) {
    return {
      allowed: false,
      code: 'STUDIO_DISABLED',
      errorCode: 'AI_STUDIO_DISABLED_GLOBALLY',
      reason:
        'Le module Syncrolum AI Studio est temporairement désactivé pour maintenance par les administrateurs.',
    };
  }

  // 2. Vérification Surcharges & Statut Spécifique du Tenant
  const override = await prisma.aIStudioTenantOverride.findUnique({
    where: { organizationId },
  });

  if (override && !override.isEnabled) {
    await recordIncidentLog({
      organizationId,
      category: 'SECURITY_BLOCK',
      severity: 'WARNING',
      message: `Tentative d’action bloquée : AI Studio suspendu pour cette organisation (${(override as any).suspendedReason || (override as any).suspensionReason || 'Raison non spécifiée'}).`,
    });

    return {
      allowed: false,
      code: 'TENANT_SUSPENDED',
      errorCode: 'TENANT_SUSPENDED',
      reason:
        (override as any).suspendedReason ||
        (override as any).suspensionReason ||
        'L’accès AI Studio de votre organisation est actuellement suspendu. Veuillez contacter le support Syncrolum.',
    };
  }

  // 3. Déterminer le plan d'abonnement actif du tenant
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { id: true, name: true, plan: true },
  });

  if (!org) {
    return { allowed: false, code: 'TENANT_SUSPENDED', reason: 'Organisation introuvable.' };
  }

  // Récupérer le quota de base configuré en base pour ce plan
  const planKey = ((org as any).plan || 'STARTER').toUpperCase();
  let planQuota = await prisma.aIStudioPlanQuota.findUnique({
    where: { planKey },
  });

  if (!planQuota) {
    await ensurePlanQuotasSeeded();
    planQuota = await prisma.aIStudioPlanQuota.findUnique({ where: { planKey } });
  }

  const baseQuota = planQuota || DEFAULT_PLAN_QUOTAS[planKey]!;
  const customQuotas = (override?.customQuotasJson as Record<string, number> | null) || {};

  const effectiveMonthlyCredits = customQuotas.monthlyCredits ?? baseQuota.monthlyCredits;
  const effectiveBonusCredits = override?.bonusCredits ?? 0;
  const totalCreditsAllowed = effectiveMonthlyCredits + effectiveBonusCredits;

  const effectiveMaxProjects = customQuotas.maxProjects ?? baseQuota.maxProjects;
  const effectiveMaxPublishedPages = customQuotas.maxPublishedPages ?? baseQuota.maxPublishedPages;
  const effectiveMaxCustomDomains = customQuotas.maxCustomDomains ?? baseQuota.maxCustomDomains;

  // 4. Contrôles par type d'action
  if (action === 'PROJECT_CREATE') {
    const currentProjects = await prisma.aIStudioProject.count({
      where: { organizationId, status: { not: 'ARCHIVED' } },
    });

    if (currentProjects >= effectiveMaxProjects) {
      await recordIncidentLog({
        organizationId,
        category: 'QUOTA_EXCEEDED',
        severity: 'WARNING',
        message: `Plafond de projets atteint : ${currentProjects}/${effectiveMaxProjects} projets créés.`,
      });

      return {
        allowed: false,
        code: 'QUOTA_EXCEEDED',
        reason: `Vous avez atteint la limite de votre forfait (${currentProjects}/${effectiveMaxProjects} projets actifs). Passez au plan supérieur pour débloquer plus d’espaces.`,
        limit: effectiveMaxProjects,
        current: currentProjects,
      };
    }
  }

  if (action === 'PAGE_PUBLISH') {
    const currentPublishedPages = await prisma.aIStudioPage.count({
      where: {
        organizationId,
        project: { status: 'PUBLISHED' },
      },
    });

    if (currentPublishedPages >= effectiveMaxPublishedPages) {
      await recordIncidentLog({
        organizationId,
        category: 'QUOTA_EXCEEDED',
        severity: 'WARNING',
        message: `Plafond de pages publiées atteint : ${currentPublishedPages}/${effectiveMaxPublishedPages}.`,
      });

      return {
        allowed: false,
        code: 'QUOTA_EXCEEDED',
        reason: `Votre forfait autorise jusqu’à ${effectiveMaxPublishedPages} pages publiées en ligne (${currentPublishedPages} actives).`,
        limit: effectiveMaxPublishedPages,
        current: currentPublishedPages,
      };
    }
  }

  if (action === 'DOMAIN_ADD') {
    const currentDomains = await prisma.aIStudioDomain.count({
      where: { organizationId },
    });

    if (currentDomains >= effectiveMaxCustomDomains) {
      await recordIncidentLog({
        organizationId,
        category: 'QUOTA_EXCEEDED',
        severity: 'WARNING',
        message: `Plafond de domaines personnalisés atteint : ${currentDomains}/${effectiveMaxCustomDomains}.`,
      });

      return {
        allowed: false,
        code: 'QUOTA_EXCEEDED',
        reason: `Vous avez configuré ${currentDomains}/${effectiveMaxCustomDomains} domaines personnalisés autorisés par votre abonnement.`,
        limit: effectiveMaxCustomDomains,
        current: currentDomains,
      };
    }
  }

  if (action === 'AI_GENERATION') {
    const monthKey = getCurrentMonthKey();
    const usageSum = await prisma.aIStudioUsage.aggregate({
      _sum: { creditsCharged: true },
      where: { organizationId, monthKey },
    });

    const creditsUsed = usageSum._sum.creditsCharged ?? 0;

    if (creditsUsed + estimatedCredits > totalCreditsAllowed) {
      await recordIncidentLog({
        organizationId,
        category: 'QUOTA_EXCEEDED',
        severity: 'WARNING',
        message: `Crédits IA épuisés pour le mois ${monthKey} : ${creditsUsed}/${totalCreditsAllowed} utilisés (tentative débit: ${estimatedCredits}).`,
      });

      return {
        allowed: false,
        code: 'QUOTA_EXCEEDED',
        reason: `Votre réserve de crédits IA pour ce mois est épuisée (${creditsUsed}/${totalCreditsAllowed} crédits consommés). Renouvelez vos crédits ou contactez votre administrateur.`,
        limit: totalCreditsAllowed,
        current: creditsUsed,
      };
    }
  }

  // Calcul final des crédits restants
  const usageSum = await prisma.aIStudioUsage.aggregate({
    _sum: { creditsCharged: true },
    where: { organizationId },
  });
  const currentCreditsUsed = usageSum?._sum?.creditsCharged ?? 0;

  return {
    allowed: true,
    remainingCredits: Math.max(0, totalCreditsAllowed - currentCreditsUsed),
  };
}

/**
 * Enregistre un incident de gouvernance
 */
export async function recordIncidentLog(params: {
  category?: 'AI_PROVIDER_ERROR' | 'QUOTA_EXCEEDED' | 'DEPLOY_ERROR' | 'SECURITY_BLOCK' | string;
  action?: string;
  severity?: 'INFO' | 'WARNING' | 'CRITICAL' | 'WARN' | 'ERROR' | string;
  message?: string;
  errorMessage?: string;
  organizationId?: string | null;
  projectId?: string | null;
  metadata?: Record<string, unknown>;
  metadataJson?: any;
}) {
  try {
    const category = params.category || params.action || 'GENERAL';
    const message = params.message || params.errorMessage || 'Incident AI Studio';
    const severity =
      params.severity === 'WARN'
        ? 'WARNING'
        : params.severity === 'ERROR'
          ? 'CRITICAL'
          : params.severity || 'WARNING';

    return await prisma.aIStudioIncidentLog.create({
      data: {
        category,
        severity,
        message,
        organizationId: params.organizationId || null,
        projectId: params.projectId || null,
        metadataJson: (params.metadata || params.metadataJson || {}) as any,
      },
    });
  } catch (err) {
    console.error('[AI Studio Governance] Échec enregistrement incident log:', err);
    return null;
  }
}

/**
 * Débite et enregistre une consommation réelle de crédits IA
 */
export async function deductCredits(params: {
  organizationId: string;
  userId?: string | null;
  projectId?: string | null;
  model: string;
  operation:
    | 'GENERATE_INITIAL'
    | 'REVISE_PAGE'
    | 'CODE_FIX'
    | 'CODE_EXPLAIN'
    | 'SEO_OPTIMIZE'
    | string;
  promptTokens?: number;
  completionTokens?: number;
  credits?: number;
}) {
  const {
    organizationId,
    userId,
    projectId,
    model,
    operation,
    promptTokens = 0,
    completionTokens = 0,
    credits = 1,
  } = params;

  const monthKey = getCurrentMonthKey();

  return prisma.aIStudioUsage.create({
    data: {
      organizationId,
      userId: userId || null,
      projectId: projectId || null,
      monthKey,
      model,
      operation,
      promptTokens,
      completionTokens,
      creditsCharged: Math.max(1, credits),
    },
  });
}

/**
 * Rapport consolidé de consommation et quotas pour un tenant
 */
export async function getTenantUsageReport(organizationId: string) {
  const monthKey = getCurrentMonthKey();

  const [
    globalConfig,
    override,
    org,
    usageAgg,
    projectsCount,
    publishedPagesCount,
    domainsCount,
    recentUsages,
  ] = await Promise.all([
    getOrCreateGlobalConfig(),
    prisma.aIStudioTenantOverride.findUnique({ where: { organizationId } }),
    prisma.organization.findUnique({
      where: { id: organizationId },
      select: { id: true, name: true },
    }),
    prisma.aIStudioUsage.aggregate({
      _sum: { creditsCharged: true, promptTokens: true, completionTokens: true },
      where: { organizationId, monthKey },
    }),
    prisma.aIStudioProject.count({ where: { organizationId, status: { not: 'ARCHIVED' } } }),
    prisma.aIStudioPage.count({ where: { organizationId, project: { status: 'PUBLISHED' } } }),
    prisma.aIStudioDomain.count({ where: { organizationId } }),
    prisma.aIStudioUsage.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
  ]);

  const planKey = 'STARTER';
  const planQuota =
    (await prisma.aIStudioPlanQuota.findUnique({ where: { planKey } })) ||
    DEFAULT_PLAN_QUOTAS[planKey]!;
  const customQuotas = (override?.customQuotasJson as Record<string, number> | null) || {};

  const monthlyCredits = customQuotas.monthlyCredits ?? planQuota.monthlyCredits;
  const bonusCredits = override?.bonusCredits ?? 0;
  const totalCredits = monthlyCredits + bonusCredits;
  const usedCredits = usageAgg._sum.creditsCharged ?? 0;
  const remainingCredits = Math.max(0, totalCredits - usedCredits);
  const creditsPercentage =
    totalCredits > 0 ? Math.min(100, Math.round((usedCredits / totalCredits) * 100)) : 0;

  const maxProjects = customQuotas.maxProjects ?? planQuota.maxProjects;
  const maxPublishedPages = customQuotas.maxPublishedPages ?? planQuota.maxPublishedPages;
  const maxCustomDomains = customQuotas.maxCustomDomains ?? planQuota.maxCustomDomains;

  return {
    isGlobalEnabled: globalConfig.isEnabled,
    isTenantEnabled: override ? override.isEnabled : true,
    suspendedReason: override?.suspendedReason || null,
    plan: {
      key: planKey,
      label: planQuota.label,
    },
    credits: {
      monthly: monthlyCredits,
      bonus: bonusCredits,
      total: totalCredits,
      used: usedCredits,
      remaining: remainingCredits,
      percentage: creditsPercentage,
      monthKey,
    },
    limits: {
      projects: {
        current: projectsCount,
        max: maxProjects,
        percentage: Math.min(100, Math.round((projectsCount / maxProjects) * 100)),
      },
      publishedPages: {
        current: publishedPagesCount,
        max: maxPublishedPages,
        percentage: Math.min(100, Math.round((publishedPagesCount / maxPublishedPages) * 100)),
      },
      domains: {
        current: domainsCount,
        max: maxCustomDomains,
        percentage:
          maxCustomDomains > 0
            ? Math.min(100, Math.round((domainsCount / maxCustomDomains) * 100))
            : 0,
      },
    },
    tokens: {
      prompt: usageAgg._sum.promptTokens ?? 0,
      completion: usageAgg._sum.completionTokens ?? 0,
      total: (usageAgg._sum.promptTokens ?? 0) + (usageAgg._sum.completionTokens ?? 0),
    },
    recentUsages: recentUsages.map((u) => ({
      id: u.id,
      operation: u.operation,
      model: u.model,
      creditsCharged: u.creditsCharged,
      promptTokens: u.promptTokens,
      completionTokens: u.completionTokens,
      createdAt: u.createdAt.toISOString(),
    })),
  };
}
