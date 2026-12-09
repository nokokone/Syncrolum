export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';
import { checkTenantQuota } from '@/lib/ai-studio/governance/quota-enforcer';
import { publishProject, getProjectDeployments } from '@/lib/ai-studio/deployment-engine';

const PublishBodySchema = z.object({
  publicSlug: z
    .string()
    .min(2, 'Le slug public doit contenir au moins 2 caractères')
    .max(60, 'Le slug public ne peut pas dépasser 60 caractères')
    .regex(
      /^[a-zA-Z0-9\-_]+$/,
      'Le slug ne peut contenir que des lettres, chiffres, tirets et underscores',
    )
    .optional(),
  force: z.boolean().optional(),
});

export async function GET(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    try {
      const auth = await requireUserAndOrg(req, { needCsrf: false });
      if (auth instanceof NextResponse) {
        return auth;
      }

      const { id: projectId } = await props.params;

      const data = await getProjectDeployments(projectId, auth.organizationId);

      return NextResponse.json({
        success: true,
        ...data,
      });
    } catch (err: unknown) {
      return jsonError(
        (err instanceof Error ? err.message : undefined) ||
          'Erreur lors de la récupération des déploiements',
        500,
      );
    }
  });
}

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
      const parseRes = PublishBodySchema.safeParse(rawBody);

      if (!parseRes.success) {
        return jsonError(parseRes.error.issues[0]?.message || 'Données invalides', 400);
      }

      const { publicSlug, force } = parseRes.data;

      // Vérification stricte des quotas & gouvernance AI Studio
      const quotaCheck = await checkTenantQuota({
        organizationId: auth.organizationId,
        action: 'PAGE_PUBLISH',
      });
      if (!quotaCheck.allowed) {
        return jsonError(
          quotaCheck.errorCode || 'QUOTA_EXCEEDED',
          quotaCheck.errorCode === 'TENANT_SUSPENDED' ? 403 : 402,
          quotaCheck.reason || 'Quota de publications AI Studio dépassé.',
        );
      }

      const result = await publishProject({
        projectId,
        organizationId: auth.organizationId,
        userId: auth.userId,
        publicSlug,
        force,
      });

      return NextResponse.json({
        success: true,
        deployment: result.deployment,
        preflight: result.preflight,
      });
    } catch (err: unknown) {
      return jsonError(
        (err instanceof Error ? err.message : undefined) ||
          'Erreur lors de la publication du projet',
        400,
      );
    }
  });
}
