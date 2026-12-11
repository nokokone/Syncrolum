// GET /api/superadmin/ai-studio/tenants
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireSuperadmin } from '@/lib/server/middleware';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { prisma } from '@/lib/server/prisma';
import { getCurrentMonthKey } from '@/lib/ai-studio/governance/quota-enforcer';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireSuperadmin(req.headers.get('authorization'));
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search')?.toLowerCase() || '';
    const monthKey = getCurrentMonthKey();

    const whereClause = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { slug: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const orgs = await prisma.organization.findMany({
      where: whereClause,
      include: {
        aiStudioTenantOverride: true,
        _count: {
          select: {
            aiStudioProjects: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    // Agrégation de la consommation mensuelle par organisation
    const tenantSummaries = await Promise.all(
      orgs.map(async (orgRaw) => {
        const org = orgRaw as any;
        const [usageAgg, liveDeploymentsCount] = await Promise.all([
          prisma.aIStudioUsage.aggregate({
            _sum: { creditsCharged: true, promptTokens: true, completionTokens: true },
            where: { organizationId: org.id, monthKey },
          }),
          prisma.aIStudioDeployment.count({
            where: { organizationId: org.id, status: 'LIVE' },
          }),
        ]);

        const override = org.aiStudioTenantOverride;

        return {
          organizationId: org.id,
          name: org.name,
          organizationName: org.name,
          slug: org.slug,
          organizationSlug: org.slug,
          plan: org.plan || 'STARTER',
          isEnabled: override ? override.isEnabled : true,
          suspendedReason: override?.suspendedReason || null,
          bonusCredits: override?.bonusCredits || 0,
          customQuotas: (override?.customQuotasJson as Record<string, number> | null) || null,
          customQuotasJson: (override?.customQuotasJson as Record<string, number> | null) || null,
          projectsCount: org._count?.aiStudioProjects || 0,
          liveDeploymentsCount,
          creditsChargedMonth: usageAgg._sum.creditsCharged || 0,
          creditsChargedThisMonth: usageAgg._sum.creditsCharged || 0,
          tokensUsedMonth:
            (usageAgg._sum.promptTokens || 0) + (usageAgg._sum.completionTokens || 0),
          createdAt: org.createdAt.toISOString(),
        };
      }),
    );

    return NextResponse.json({
      tenants: tenantSummaries,
      totalCount: tenantSummaries.length,
      currentMonth: monthKey,
    });
  });
}
