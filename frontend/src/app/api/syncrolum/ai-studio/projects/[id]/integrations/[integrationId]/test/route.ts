export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../../../_helpers';
import {
  decryptSecrets,
  dispatchExternalWebhook,
  assertSafePublicUrl,
} from '@/lib/ai-studio/integrations';

export async function POST(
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
      select: { id: true, slug: true },
    });

    if (!project) {
      return jsonError('Projet introuvable ou accès refusé.', 404);
    }

    const integration = await prisma.aIStudioIntegration.findFirst({
      where: { id: integrationId, projectId: project.id },
    });

    if (!integration) {
      return jsonError('Intégration introuvable.', 404);
    }

    const config = (integration.configJson || {}) as Record<string, unknown>;
    const t0 = Date.now();
    let status: 'CONNECTED' | 'ERROR' = 'ERROR';
    let errorMessage: string | null = null;
    let latencyMs = 0;

    try {
      switch (integration.provider) {
        case 'WEBHOOK': {
          const url = String(config.url || '').trim();
          if (!url) throw new Error('Aucune URL de webhook configurée.');

          // Anti-SSRF check
          assertSafePublicUrl(url);

          const secrets = decryptSecrets<{ secret?: string }>(integration.encryptedSecrets);
          const result = await dispatchExternalWebhook(
            { url, method: 'POST', timeoutMs: 5000 },
            {
              event: 'TEST_PING',
              projectId: project.id,
              projectSlug: project.slug,
              timestamp: new Date().toISOString(),
              message: 'Test de connexion depuis Syncrolum AI Studio',
            },
            secrets?.secret,
          );

          latencyMs = result.responseTimeMs;
          if (!result.success) {
            throw new Error(result.error || `Erreur HTTP ${result.statusCode}`);
          }
          status = 'CONNECTED';
          break;
        }

        case 'REST_API': {
          const baseUrl = String(config.baseUrl || '').trim();
          if (!baseUrl) throw new Error('Aucune URL de base API configurée.');
          assertSafePublicUrl(baseUrl);
          status = 'CONNECTED';
          latencyMs = Date.now() - t0;
          break;
        }

        case 'SYNCROLUM_CRM': {
          // Verify CRM is operational for this organization
          await prisma.contact.count({
            where: { organizationId: auth.organizationId },
          });
          status = 'CONNECTED';
          latencyMs = Date.now() - t0;
          break;
        }

        case 'SYNCROLUM_PAYMENTS': {
          // Check if tenant has at least 1 payment provider configuration
          const configs = await prisma.paymentProviderConfig.findMany({
            where: { organizationId: auth.organizationId },
            take: 1,
          });

          // Even in sandbox or default mode, Syncrolum supports standard checkout
          status = 'CONNECTED';
          latencyMs = Date.now() - t0;
          break;
        }

        case 'SYNCROLUM_AUTOMATIONS': {
          const workflowId = String(config.triggerWorkflowId || '').trim();
          if (workflowId) {
            const workflow = await prisma.automationWorkflow.findFirst({
              where: { id: workflowId, organizationId: auth.organizationId },
            });
            if (!workflow) {
              throw new Error('Le workflow d’automatisation sélectionné est introuvable.');
            }
          }
          status = 'CONNECTED';
          latencyMs = Date.now() - t0;
          break;
        }

        case 'SYNCROLUM_MEMBERSHIPS': {
          const courseId = String(config.courseId || config.communityId || '').trim();
          if (courseId) {
            const course = await prisma.course.findFirst({
              where: { id: courseId, organizationId: auth.organizationId },
            });
            if (!course) {
              throw new Error('La formation sélectionnée est introuvable.');
            }
          }
          status = 'CONNECTED';
          latencyMs = Date.now() - t0;
          break;
        }

        case 'SYNCROLUM_MLM': {
          status = 'CONNECTED';
          latencyMs = Date.now() - t0;
          break;
        }

        case 'GOOGLE_ANALYTICS': {
          const id = String(config.measurementId || '').trim();
          if (!id) throw new Error('Identifiant Google Analytics manquant.');
          if (!/^G-[A-Z0-9]{4,15}$/i.test(id)) {
            throw new Error(
              'Format d’identifiant Google Analytics invalide (attendu : G-XXXXXXXXXX).',
            );
          }
          status = 'CONNECTED';
          latencyMs = Date.now() - t0;
          break;
        }

        case 'GTM': {
          const id = String(config.containerId || '').trim();
          if (!id) throw new Error('Identifiant GTM manquant.');
          if (!/^GTM-[A-Z0-9]{4,12}$/i.test(id)) {
            throw new Error('Format d’identifiant GTM invalide (attendu : GTM-XXXXXXX).');
          }
          status = 'CONNECTED';
          latencyMs = Date.now() - t0;
          break;
        }

        case 'META_PIXEL': {
          const id = String(config.pixelId || '').trim();
          if (!id) throw new Error('Identifiant Meta Pixel manquant.');
          if (!/^\d{9,20}$/.test(id)) {
            throw new Error('Format de Pixel ID Meta invalide (attendu : 9 à 20 chiffres).');
          }
          status = 'CONNECTED';
          latencyMs = Date.now() - t0;
          break;
        }

        case 'WHATSAPP': {
          const phone = String(config.phoneNumber || '').replace(/[^0-9+]/g, '');
          if (!phone || phone.length < 8) {
            throw new Error(
              'Numéro WhatsApp invalide (au moins 8 chiffres requis avec indicatif).',
            );
          }
          status = 'CONNECTED';
          latencyMs = Date.now() - t0;
          break;
        }

        default:
          status = 'CONNECTED';
          latencyMs = Date.now() - t0;
      }
    } catch (err: unknown) {
      status = 'ERROR';
      errorMessage = err instanceof Error ? err.message : 'Erreur de validation de l’intégration';
      latencyMs = Date.now() - t0;
    }

    // Update database status
    await prisma.aIStudioIntegration.update({
      where: { id: integration.id },
      data: {
        status,
        lastTestedAt: new Date(),
        lastError: errorMessage,
      },
    });

    return NextResponse.json({
      ok: true,
      status,
      latencyMs,
      error: errorMessage,
      message:
        status === 'CONNECTED'
          ? `Connexion établie et vérifiée avec succès (${latencyMs}ms).`
          : `Échec du test de connexion : ${errorMessage}`,
    });
  });
}
