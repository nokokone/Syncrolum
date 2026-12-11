// GET /api/superadmin/ai-studio/overview
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireSuperadmin } from '@/lib/server/middleware';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { prisma } from '@/lib/server/prisma';
import {
  getCurrentMonthKey,
  getOrCreateGlobalConfig,
} from '@/lib/ai-studio/governance/quota-enforcer';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireSuperadmin(req.headers.get('authorization'));
    if (auth instanceof NextResponse) return auth;

    const monthKey = getCurrentMonthKey();
    const globalConfig = await getOrCreateGlobalConfig();

    const [totalTenants, totalProjects, liveDeployments, usageAgg, recentIncidents, topUsages] =
      await Promise.all([
        prisma.organization.count(),
        prisma.aIStudioProject.count({ where: { status: { not: 'ARCHIVED' } } }),
        prisma.aIStudioDeployment.count({ where: { status: 'LIVE' } }),
        prisma.aIStudioUsage.aggregate({
          _sum: { creditsCharged: true, promptTokens: true, completionTokens: true },
          where: { monthKey },
        }),
        prisma.aIStudioIncidentLog.findMany({
          orderBy: { createdAt: 'desc' },
          take: 10,
        }),
        prisma.aIStudioUsage.groupBy({
          by: ['organizationId'],
          _sum: { creditsCharged: true },
          where: { monthKey },
          orderBy: { _sum: { creditsCharged: 'desc' } },
          take: 5,
        }),
      ]);

    // Résoudre le nom des top tenants
    const topTenants = await Promise.all(
      topUsages.map(async (u) => {
        const org = await prisma.organization.findUnique({
          where: { id: u.organizationId },
          select: { id: true, name: true, slug: true },
        });
        return {
          organizationId: u.organizationId,
          name: org?.name || 'Organisation inconnue',
          slug: org?.slug || 'inconnu',
          credits: u._sum.creditsCharged || 0,
        };
      }),
    );

    const totalCreditsMonth = usageAgg._sum.creditsCharged || 0;
    const totalTokensMonth =
      (usageAgg._sum.promptTokens || 0) + (usageAgg._sum.completionTokens || 0);
    // Estimation indicative du coût OpenAI/OpenRouter (moyenne $0.002 / 1k tokens)
    const estimatedCostUsd = Math.round((totalTokensMonth / 1000) * 0.002 * 100) / 100;

    return NextResponse.json({
      overview: {
        isGlobalEnabled: globalConfig.isEnabled,
        defaultProvider: globalConfig.defaultProvider,
        defaultModel: globalConfig.defaultModel,
        currentMonth: monthKey,
        totalTenants,
        totalProjects,
        liveDeployments,
        totalCreditsMonth,
        totalTokensMonth,
        estimatedCostUsd,
      },
      topTenants,
      recentIncidents: recentIncidents.map((inc) => ({
        id: inc.id,
        category: inc.category,
        severity: inc.severity,
        message: inc.message,
        organizationId: inc.organizationId,
        projectId: inc.projectId,
        createdAt: inc.createdAt.toISOString(),
      })),
    });
  });
}
