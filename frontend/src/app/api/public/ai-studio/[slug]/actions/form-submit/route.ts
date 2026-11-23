export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { getRedis } from '@/lib/server/redis';
import {
  executeCrmLeadCapture,
  executeAutomationTrigger,
  executeMlmAttribution,
  executeMembershipsEnrollment,
  dispatchExternalWebhook,
  decryptSecrets,
  type CRMIntegrationConfig,
  type AutomationsIntegrationConfig,
  type MlmIntegrationConfig,
  type MembershipsIntegrationConfig,
  type WebhookIntegrationConfig,
} from '@/lib/ai-studio/integrations';

const FormSubmitSchema = z.object({
  email: z.string().email('Format email invalide').optional().or(z.literal('')),
  phone: z.string().optional(),
  name: z.string().max(120).optional(),
  firstName: z.string().max(60).optional(),
  lastName: z.string().max(60).optional(),
  company: z.string().max(100).optional(),
  message: z.string().max(2000).optional(),
  fields: z.record(z.string(), z.unknown()).optional(),
  sourceUrl: z.string().url().optional().or(z.string()),
  referrer: z.string().optional(),
  sponsorCode: z.string().optional(),
});

// Simple sliding window rate limit (60 submissions per hour per IP)
async function rateLimitCheck(ip: string, projectId: string): Promise<boolean> {
  const redis = getRedis();
  const key = `ratelimit:ai-studio:submit:${projectId}:${ip}`;
  if (!redis) return true; // dev fallback
  try {
    const current = await redis.incr(key);
    if (current === 1) {
      await redis.expire(key, 3600);
    }
    return current <= 60;
  } catch {
    return true;
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug: projectId } = await params;

  // Rate limiting by client IP
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
  const allowed = await rateLimitCheck(ip, projectId);
  if (!allowed) {
    return NextResponse.json(
      { ok: false, error: 'Trop de requêtes. Veuillez patienter.' },
      { status: 429 },
    );
  }

  // Look up project (by ID or slug)
  const project = await prisma.aIStudioProject.findFirst({
    where: {
      OR: [{ id: projectId }, { slug: projectId }],
    },
    select: {
      id: true,
      slug: true,
      organizationId: true,
      status: true,
    },
  });

  if (!project || project.status === 'ARCHIVED') {
    return NextResponse.json(
      { ok: false, error: 'Projet introuvable ou non disponible.' },
      { status: 404 },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = FormSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Données invalides' },
      { status: 400 },
    );
  }

  const formData = parsed.data;

  // Ensure at least email, phone or name is provided
  if (!formData.email && !formData.phone && !formData.name && !formData.firstName) {
    return NextResponse.json(
      { ok: false, error: 'Veuillez renseigner au moins un email ou un numéro de téléphone.' },
      { status: 400 },
    );
  }

  // Fetch active integrations for this project
  const integrations = await prisma.aIStudioIntegration.findMany({
    where: {
      projectId: project.id,
      enabled: true,
    },
  });

  let contactId: string | undefined;
  const executionResults: Record<string, unknown> = {};

  // 1. CRM Integration
  const crmIntegration = integrations.find((i) => i.provider === 'SYNCROLUM_CRM');
  if (crmIntegration) {
    try {
      const crmResult = await executeCrmLeadCapture({
        organizationId: project.organizationId,
        projectId: project.id,
        projectSlug: project.slug,
        data: formData,
        config: (crmIntegration.configJson || {}) as CRMIntegrationConfig,
      });
      contactId = crmResult.contactId;
      executionResults.crm = { success: true, contactId, isNew: crmResult.isNew };
    } catch (err: unknown) {
      executionResults.crm = { success: false, error: (err as Error).message };
    }
  }

  // 2. MLM Attribution (if contact was created)
  const mlmIntegration = integrations.find((i) => i.provider === 'SYNCROLUM_MLM');
  if (mlmIntegration && contactId) {
    try {
      const mlmResult = await executeMlmAttribution({
        organizationId: project.organizationId,
        contactId,
        sponsorCodeOrId: formData.sponsorCode,
        config: (mlmIntegration.configJson || {}) as MlmIntegrationConfig,
      });
      executionResults.mlm = mlmResult;
    } catch {
      // non-blocking
    }
  }

  // 3. Automations Integration (if contact was created)
  const automationsIntegration = integrations.find((i) => i.provider === 'SYNCROLUM_AUTOMATIONS');
  if (automationsIntegration && contactId) {
    try {
      const autoResult = await executeAutomationTrigger({
        organizationId: project.organizationId,
        projectId: project.id,
        contactId,
        config: (automationsIntegration.configJson || {}) as AutomationsIntegrationConfig,
        eventPayload: {
          formData,
          sourceUrl: formData.sourceUrl,
        },
      });
      executionResults.automations = autoResult;
    } catch (err: unknown) {
      executionResults.automations = { success: false, error: (err as Error).message };
    }
  }

  // 4. Memberships Integration (if contact was created)
  const membershipsIntegration = integrations.find((i) => i.provider === 'SYNCROLUM_MEMBERSHIPS');
  if (membershipsIntegration && contactId) {
    try {
      const memResult = await executeMembershipsEnrollment({
        organizationId: project.organizationId,
        contactId,
        email: formData.email,
        config: (membershipsIntegration.configJson || {}) as MembershipsIntegrationConfig,
      });
      executionResults.memberships = memResult;
    } catch {
      // non-blocking
    }
  }

  // 5. External Webhook Integration
  const webhookIntegration = integrations.find((i) => i.provider === 'WEBHOOK');
  if (webhookIntegration) {
    try {
      const config = (webhookIntegration.configJson || {}) as unknown as WebhookIntegrationConfig;
      if (config.url) {
        const secrets = decryptSecrets<{ secret?: string }>(webhookIntegration.encryptedSecrets);
        const webhookResult = await dispatchExternalWebhook(
          config,
          {
            event: 'FORM_SUBMITTED',
            projectId: project.id,
            projectSlug: project.slug,
            formData,
            contactId,
            submittedAt: new Date().toISOString(),
          },
          secrets?.secret,
        );
        executionResults.webhook = webhookResult;
      }
    } catch (err: unknown) {
      executionResults.webhook = { success: false, error: (err as Error).message };
    }
  }

  // Track submission in deployment metrics if any
  try {
    const deployment = await prisma.aIStudioDeployment.findFirst({
      where: { projectId: project.id, status: 'ACTIVE' },
      orderBy: { deployedAt: 'desc' },
    });
    if (deployment) {
      const metrics = (deployment.metricsJson as any) || { views: 0, submissions: 0 };
      metrics.submissions = (metrics.submissions || 0) + 1;
      await prisma.aIStudioDeployment.update({
        where: { id: deployment.id },
        data: { metricsJson: metrics },
      });
    }
  } catch {
    // Non-blocking telemetry
  }

  return NextResponse.json({
    ok: true,
    message: 'Votre demande a été transmise avec succès.',
    contactId,
    executionResults,
  });
}
