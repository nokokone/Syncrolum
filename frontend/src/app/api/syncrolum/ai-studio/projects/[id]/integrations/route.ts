// GET, POST, DELETE /api/syncrolum/ai-studio/projects/[id]/integrations
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const project = await prisma.aIStudioProject.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!project) {
      return jsonError('Projet introuvable.', 404);
    }

    // Récupérer les intégrations du projet + les services disponibles dans l'organisation
    const [integrations, contacts, paymentConfigs, workflows] = await Promise.all([
      prisma.aIStudioIntegration.findMany({
        where: { projectId: project.id },
        orderBy: { createdAt: 'desc' },
      }),
      // CRM Tags disponibles depuis les contacts
      prisma.contact.findMany({
        where: { organizationId: auth.organizationId },
        select: { tags: true },
        take: 100,
      }),
      // Passerelles de paiement activées
      prisma.paymentProviderConfig.findMany({
        where: { organizationId: auth.organizationId, isEnabled: true },
        select: { id: true, provider: true, mode: true, isDefault: true },
      }),
      // Workflows d'automatisation existants
      prisma.automationWorkflow.findMany({
        where: { organizationId: auth.organizationId, status: 'PUBLISHED' },
        select: { id: true, name: true, status: true },
        take: 50,
      }),
    ]);

    const uniqueTags = Array.from(new Set(contacts.flatMap((c) => c.tags || [])));

    return NextResponse.json({
      integrations,
      availableServices: {
        crmTags: uniqueTags.map((name) => ({ id: name, name })),
        paymentGateways: paymentConfigs,
        automationWorkflows: workflows,
      },
    });
  });
}

const UpsertIntegrationSchema = z.object({
  serviceType: z.enum([
    'CRM_FORM',
    'PAYMENT_GATEWAY',
    'AUTOMATION_WORKFLOW',
    'MLM_AFFILIATION',
    'WEBHOOK',
    'GOOGLE_ANALYTICS',
    'META_PIXEL',
    'WHATSAPP_CHAT',
  ]),
  configJson: z.record(z.string(), z.any()),
  isEnabled: z.boolean().default(true),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = UpsertIntegrationSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('Configuration d’intégration invalide.', 400);
    }

    const { serviceType, configJson, isEnabled } = parsed.data;

    const project = await prisma.aIStudioProject.findFirst({
      where: { id, organizationId: auth.organizationId },
    });

    if (!project) {
      return jsonError('Projet introuvable.', 404);
    }

    // Upsert integration
    const existing = await prisma.aIStudioIntegration.findFirst({
      where: { projectId: project.id, type: serviceType },
    });

    const integration = existing
      ? await prisma.aIStudioIntegration.update({
          where: { id: existing.id },
          data: {
            configJson: configJson as any,
            enabled: isEnabled,
            updatedAt: new Date(),
          },
        })
      : await prisma.aIStudioIntegration.create({
          data: {
            projectId: project.id,
            type: serviceType,
            name: serviceType,
            configJson: configJson as any,
            enabled: isEnabled,
          },
        });

    return NextResponse.json({
      success: true,
      integration,
      message: `Intégration ${serviceType} configurée avec succès.`,
    });
  });
}
