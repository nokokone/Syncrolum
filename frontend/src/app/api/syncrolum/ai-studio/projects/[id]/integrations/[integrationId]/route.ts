export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../../_helpers';
import {
  encryptSecrets,
  sanitizeIntegrationForClient,
} from '@/lib/ai-studio/integrations';

const UpdateIntegrationSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  enabled: z.boolean().optional(),
  configJson: z.record(z.string(), z.unknown()).optional(),
  secrets: z.record(z.string(), z.unknown()).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; integrationId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id: projectId, integrationId } = await params;

    const project = await prisma.aIStudioProject.findFirst({
      where: { id: projectId, organizationId: auth.organizationId },
      select: { id: true },
    });

    if (!project) {
      return jsonError('Projet introuvable ou accès refusé.', 404);
    }

    const existing = await prisma.aIStudioIntegration.findFirst({
      where: { id: integrationId, projectId: project.id },
    });

    if (!existing) {
      return jsonError('Intégration introuvable.', 404);
    }

    const body = await req.json().catch(() => null);
    const parsed = UpdateIntegrationSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || 'Données invalides.', 400);
    }

    const { name, enabled, configJson, secrets } = parsed.data;

    let encryptedSecrets = undefined;
    if (secrets && Object.keys(secrets).length > 0) {
      encryptedSecrets = encryptSecrets(secrets);
    }

    const updated = await prisma.aIStudioIntegration.update({
      where: { id: existing.id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(enabled !== undefined ? { enabled } : {}),
        ...(configJson !== undefined ? { configJson: configJson as any } : {}),
        ...(encryptedSecrets !== undefined ? { encryptedSecrets } : {}),
        // If config changed, reset status to DISCONNECTED until tested
        ...(configJson !== undefined ? { status: 'DISCONNECTED' } : {}),
      },
    });

    return NextResponse.json({
      ok: true,
      integration: sanitizeIntegrationForClient(updated),
    });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; integrationId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id: projectId, integrationId } = await params;

    const project = await prisma.aIStudioProject.findFirst({
      where: { id: projectId, organizationId: auth.organizationId },
      select: { id: true },
    });

    if (!project) {
      return jsonError('Projet introuvable ou accès refusé.', 404);
    }

    const existing = await prisma.aIStudioIntegration.findFirst({
      where: { id: integrationId, projectId: project.id },
    });

    if (!existing) {
      return jsonError('Intégration introuvable.', 404);
    }

    await prisma.aIStudioIntegration.delete({
      where: { id: existing.id },
    });

    return NextResponse.json({
      ok: true,
      deletedId: integrationId,
    });
  });
}
