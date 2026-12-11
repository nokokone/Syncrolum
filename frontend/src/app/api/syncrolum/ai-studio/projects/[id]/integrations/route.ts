export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';
import {
  encryptSecrets,
  sanitizeIntegrationForClient,
  type IntegrationProvider,
} from '@/lib/ai-studio/integrations';

const UpsertIntegrationSchema = z.object({
  provider: z
    .enum([
      'SYNCROLUM_CRM',
      'SYNCROLUM_PAYMENTS',
      'SYNCROLUM_AUTOMATIONS',
      'SYNCROLUM_SITES',
      'SYNCROLUM_MEMBERSHIPS',
      'SYNCROLUM_MLM',
      'WEBHOOK',
      'REST_API',
      'GOOGLE_ANALYTICS',
      'GTM',
      'META_PIXEL',
      'WHATSAPP',
      // Legacy aliases from Mission 002
      'CRM_FORM',
      'PAYMENT_GATEWAY',
      'AUTOMATION_WORKFLOW',
      'MLM_AFFILIATION',
      'WHATSAPP_CHAT',
    ])
    .optional(),
  serviceType: z.string().optional(),
  name: z.string().min(1).max(100).optional(),
  category: z.enum(['NATIVE', 'EXTERNAL']).optional(),
  enabled: z.boolean().optional(),
  isEnabled: z.boolean().optional(),
  configJson: z.record(z.string(), z.unknown()).default({}),
  secrets: z.record(z.string(), z.unknown()).optional(),
});

function normalizeProvider(raw?: string): IntegrationProvider {
  switch (raw) {
    case 'CRM_FORM':
      return 'SYNCROLUM_CRM';
    case 'PAYMENT_GATEWAY':
      return 'SYNCROLUM_PAYMENTS';
    case 'AUTOMATION_WORKFLOW':
      return 'SYNCROLUM_AUTOMATIONS';
    case 'MLM_AFFILIATION':
      return 'SYNCROLUM_MLM';
    case 'WHATSAPP_CHAT':
      return 'WHATSAPP';
    case 'SYNCROLUM_CRM':
    case 'SYNCROLUM_PAYMENTS':
    case 'SYNCROLUM_AUTOMATIONS':
    case 'SYNCROLUM_SITES':
    case 'SYNCROLUM_MEMBERSHIPS':
    case 'SYNCROLUM_MLM':
    case 'WEBHOOK':
    case 'REST_API':
    case 'GOOGLE_ANALYTICS':
    case 'GTM':
    case 'META_PIXEL':
    case 'WHATSAPP':
      return raw;
    default:
      return 'SYNCROLUM_CRM';
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id: projectId } = await params;

    const project = await prisma.aIStudioProject.findFirst({
      where: { id: projectId, organizationId: auth.organizationId },
      select: { id: true },
    });

    if (!project) {
      return jsonError('Projet introuvable.', 404);
    }

    const integrations = await prisma.aIStudioIntegration.findMany({
      where: { projectId: project.id },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({
      ok: true,
      integrations: integrations.map(sanitizeIntegrationForClient),
    });
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id: projectId } = await params;

    const project = await prisma.aIStudioProject.findFirst({
      where: { id: projectId, organizationId: auth.organizationId },
      select: { id: true },
    });

    if (!project) {
      return jsonError('Projet introuvable.', 404);
    }

    const body = await req.json().catch(() => null);
    const parsed = UpsertIntegrationSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message || 'Configuration d’intégration invalide.',
        400,
      );
    }

    const {
      provider: rawProvider,
      serviceType,
      name: rawName,
      category,
      enabled,
      isEnabled,
      configJson,
      secrets,
    } = parsed.data;

    const provider = normalizeProvider(rawProvider || serviceType);
    const name = rawName || provider;
    const isActived = enabled !== undefined ? enabled : isEnabled !== undefined ? isEnabled : true;
    const cat = category || (provider.startsWith('SYNCROLUM_') ? 'NATIVE' : 'EXTERNAL');

    // Encrypt sensitive secrets if provided
    let encryptedSecrets: string | null = null;
    if (secrets && Object.keys(secrets).length > 0) {
      encryptedSecrets = encryptSecrets(secrets);
    }

    const integration = await prisma.aIStudioIntegration.upsert({
      where: {
        projectId_provider: {
          projectId: project.id,
          provider,
        },
      },
      create: {
        projectId: project.id,
        organizationId: auth.organizationId,
        provider,
        type: provider,
        name,
        category: cat,
        enabled: isActived,
        configJson: configJson as any,
        encryptedSecrets,
        status: 'DISCONNECTED',
      },
      update: {
        name,
        category: cat,
        enabled: isActived,
        configJson: configJson as any,
        ...(encryptedSecrets !== null ? { encryptedSecrets } : {}),
        organizationId: auth.organizationId,
      },
    });

    return NextResponse.json({
      ok: true,
      integration: sanitizeIntegrationForClient(integration),
    });
  });
}
