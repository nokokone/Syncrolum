// GET /api/syncrolum/ai-studio/projects/[id]/analytics
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';
import { prisma } from '@/lib/server/prisma';
import {
  getProjectAnalytics,
  type AnalyticsPeriod,
} from '@/lib/ai-studio/analytics/analytics-aggregator';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id: projectId } = await params;
    if (!projectId) {
      return jsonError('Identifiant de projet requis', 400);
    }

    // Vérifier l'accès au projet et l'isolation par tenant
    const project = await prisma.aIStudioProject.findUnique({
      where: { id: projectId },
      select: { id: true, organizationId: true, name: true, slug: true },
    });

    if (!project || project.organizationId !== auth.organizationId) {
      return jsonError('Projet introuvable ou accès non autorisé', 404);
    }

    const { searchParams } = new URL(req.url);
    const periodParam = searchParams.get('period');
    const validPeriods: AnalyticsPeriod[] = ['7d', '30d', '90d', 'all'];
    const period: AnalyticsPeriod = validPeriods.includes(periodParam as AnalyticsPeriod)
      ? (periodParam as AnalyticsPeriod)
      : '30d';

    const analytics = await getProjectAnalytics({
      projectId,
      organizationId: auth.organizationId,
      period,
    });

    return NextResponse.json({
      project: {
        id: project.id,
        name: project.name,
        slug: project.slug,
      },
      analytics,
    });
  });
}
