export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../../_helpers';
import { rollbackToDeployment } from '@/lib/ai-studio/deployment-engine';

const RollbackSchema = z.object({
  deploymentId: z.string().min(1, 'Identifiant de déploiement obligatoire'),
});

export async function POST(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    try {
      const auth = await requireUserAndOrg(req, { needCsrf: true });
      if (auth instanceof NextResponse) {
        return auth;
      }

      const { id: projectId } = await props.params;
      const rawBody = await req.json().catch(() => ({}));
      const parseRes = RollbackSchema.safeParse(rawBody);

      if (!parseRes.success) {
        return jsonError(parseRes.error.issues[0]?.message || 'Données invalides', 400);
      }

      const { deploymentId } = parseRes.data;

      const restoredDeployment = await rollbackToDeployment({
        projectId,
        organizationId: auth.organizationId,
        deploymentId,
        userId: auth.userId,
      });

      return NextResponse.json({
        success: true,
        deployment: restoredDeployment,
        message: `Version v${restoredDeployment.versionNumber} restaurée avec succès !`,
      });
    } catch (err: unknown) {
      return jsonError(
        (err instanceof Error ? err.message : undefined) || 'Erreur lors du rollback',
        400,
      );
    }
  });
}
