// GET /api/syncrolum/ai-studio/usage — Track tokens and credits consumption
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    try {
      const usageLogs = await prisma.aIStudioUsage
        .findMany({
          where: { organizationId: auth.organizationId },
          orderBy: { createdAt: 'desc' },
          take: 50,
        })
        .catch(() => []);

      const totals = await prisma.aIStudioUsage
        .aggregate({
          where: { organizationId: auth.organizationId },
          _sum: {
            promptTokens: true,
            completionTokens: true,
            creditsCharged: true,
          },
          _count: true,
        })
        .catch(() => ({
          _sum: { promptTokens: 0, completionTokens: 0, creditsCharged: 0 },
          _count: 0,
        }));

      const projectsUsage = await prisma.aIStudioProject
        .findMany({
          where: { organizationId: auth.organizationId },
          select: {
            id: true,
            name: true,
            type: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        })
        .catch(() => []);

      const totalCredits = totals._sum.creditsCharged || 0;
      const totalTokens = (totals._sum.promptTokens || 0) + (totals._sum.completionTokens || 0);

      return NextResponse.json({
        summary: {
          totalCreditsConsumed: totalCredits,
          totalTokensConsumed: totalTokens,
          totalGenerations: totals._count,
          quotaCreditsAvailable: 1000,
          remainingCredits: Math.max(0, 1000 - totalCredits),
        },
        topProjects: projectsUsage,
        recentLogs: usageLogs,
      });
    } catch {
      return NextResponse.json({
        summary: {
          totalCreditsConsumed: 0,
          totalTokensConsumed: 0,
          totalGenerations: 0,
          quotaCreditsAvailable: 1000,
          remainingCredits: 1000,
        },
        topProjects: [],
        recentLogs: [],
      });
    }
  });
}
