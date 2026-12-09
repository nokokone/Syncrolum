export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';
import { checkTenantQuota } from '@/lib/ai-studio/governance/quota-enforcer';
import {
  validateHostname,
  generateVerificationToken,
  mapDomainToDTO,
} from '@/lib/ai-studio/deployment-engine';

const AddDomainSchema = z.object({
  hostname: z.string().min(3).max(120),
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

      const domains = await prisma.aIStudioDomain.findMany({
        where: { projectId, organizationId: auth.organizationId },
        orderBy: { createdAt: 'desc' },
      });

      return NextResponse.json({
        success: true,
        domains: domains.map(mapDomainToDTO),
      });
    } catch (err: unknown) {
      return jsonError(
        (err instanceof Error ? err.message : undefined) ||
          'Erreur lors de la récupération des domaines',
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
      const parseRes = AddDomainSchema.safeParse(rawBody);

      if (!parseRes.success) {
        return jsonError('Nom de domaine requis et valide', 400);
      }

      const { valid, normalizedHostname, error } = validateHostname(parseRes.data.hostname);
      if (!valid) {
        return jsonError(error || 'Format de domaine invalide', 400);
      }

      // Vérification stricte des quotas & gouvernance AI Studio
      const quotaCheck = await checkTenantQuota({
        organizationId: auth.organizationId,
        action: 'DOMAIN_ADD',
      });
      if (!quotaCheck.allowed) {
        return jsonError(
          quotaCheck.errorCode || 'QUOTA_EXCEEDED',
          quotaCheck.errorCode === 'TENANT_SUSPENDED' ? 403 : 402,
          quotaCheck.reason || 'Quota de domaines personnalisés dépassé.',
        );
      }

      // Vérifier si le domaine est déjà associé à un autre projet
      const existing = await prisma.aIStudioDomain.findUnique({
        where: { hostname: normalizedHostname },
      });

      if (existing) {
        if (existing.projectId === projectId) {
          return NextResponse.json({
            success: true,
            domain: mapDomainToDTO(existing),
            message: 'Ce domaine est déjà configuré pour ce projet.',
          });
        }
        return jsonError('Ce nom de domaine est déjà utilisé par un autre projet.', 409);
      }

      const verificationToken = generateVerificationToken();

      const createdDomain = await prisma.aIStudioDomain.create({
        data: {
          projectId,
          organizationId: auth.organizationId,
          hostname: normalizedHostname,
          verificationToken,
          status: 'PENDING_DNS',
          sslEnabled: false,
        },
      });

      return NextResponse.json({
        success: true,
        domain: mapDomainToDTO(createdDomain),
        message: 'Domaine ajouté. Veuillez configurer les enregistrements DNS indiqués.',
      });
    } catch (err: unknown) {
      return jsonError(
        (err instanceof Error ? err.message : undefined) || "Erreur lors de l'ajout du domaine",
        500,
      );
    }
  });
}
