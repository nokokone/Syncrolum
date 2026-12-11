export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const resolved = await requireUserAndOrg(req, { needCsrf: false });
    if (resolved instanceof NextResponse) return resolved;

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    try {
      const [usageLogs, activeAgentsCount, totalAgentsCount] = await Promise.all([
        prisma.aiUsageLog.findMany({
          where: {
            organizationId: resolved.organizationId,
            createdAt: { gte: thirtyDaysAgo },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.aiAgent.count({
          where: { organizationId: resolved.organizationId, isActive: true },
        }),
        prisma.aiAgent.count({
          where: { organizationId: resolved.organizationId },
        }),
      ]);

      const totalCalls = usageLogs.length;
      const totalCostCents = usageLogs.reduce((acc, log) => acc + log.billedCents, 0);
      const totalTokens = usageLogs.reduce(
        (acc, log) => acc + log.promptTokens + log.completionTokens,
        0,
      );
      const avgLatencyMs =
        totalCalls > 0
          ? Math.round(usageLogs.reduce((acc, log) => acc + log.latencyMs, 0) / totalCalls)
          : 0;

      // Groupement par agent
      const callsByAgent: Record<string, { calls: number; billedCents: number }> = {};
      for (const log of usageLogs) {
        const key = log.agentId || 'default-agent';
        const current = callsByAgent[key] ?? { calls: 0, billedCents: 0 };
        current.calls += 1;
        current.billedCents += log.billedCents;
        callsByAgent[key] = current;
      }

      return NextResponse.json({
        ok: true,
        stats: {
          period: '30d',
          totalCalls,
          totalCostCents,
          totalCostXof: Math.round(totalCostCents / 100), // En XOF standard
          totalTokens,
          avgLatencyMs,
          activeAgentsCount,
          totalAgentsCount,
          callsByAgent,
        },
      });
    } catch {
      return jsonError(
        'INTERNAL_ERROR',
        500,
        'Impossible de calculer les métriques de supervision.',
      );
    }
  });
}
