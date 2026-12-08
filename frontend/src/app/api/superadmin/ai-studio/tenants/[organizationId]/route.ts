// PATCH /api/superadmin/ai-studio/tenants/[organizationId]
/* eslint-disable @typescript-eslint/no-explicit-any -- Prisma Json columns typed as any in generated client. */
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSuperadmin } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { prisma } from '@/lib/server/prisma';

const UpdateTenantOverrideSchema = z.object({
  isEnabled: z.boolean().optional(),
  bonusCredits: z.number().int().min(0).optional(),
  suspendedReason: z.string().trim().max(300).nullable().optional(),
  customQuotas: z.record(z.string(), z.number()).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ organizationId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    // Fix E-03b : CSRF double-submit obligatoire sur mutation superadmin.
    const csrf = verifyCsrf(req);
    if (csrf) return csrf;
    const auth = await requireSuperadmin(req.headers.get('authorization'));
    if (auth instanceof NextResponse) return auth;

    const { organizationId } = await params;
    if (!organizationId) {
      return NextResponse.json({ error: 'Identifiant d’organisation requis' }, { status: 400 });
    }

    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { id: true, name: true },
    });

    if (!org) {
      return NextResponse.json({ error: 'Organisation introuvable' }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = UpdateTenantOverrideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Données de mise à jour invalides', issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const updates = parsed.data;

    const override = await prisma.aIStudioTenantOverride.upsert({
      where: { organizationId },
      update: {
        ...(updates.isEnabled !== undefined ? { isEnabled: updates.isEnabled } : {}),
        ...(updates.bonusCredits !== undefined ? { bonusCredits: updates.bonusCredits } : {}),
        ...(updates.suspendedReason !== undefined
          ? { suspendedReason: updates.suspendedReason }
          : {}),
        ...(updates.customQuotas !== undefined
          ? { customQuotasJson: updates.customQuotas as any }
          : {}),
      },
      create: {
        organizationId,
        isEnabled: updates.isEnabled ?? true,
        bonusCredits: updates.bonusCredits ?? 0,
        suspendedReason: updates.suspendedReason ?? null,
        customQuotasJson: (updates.customQuotas || {}) as any,
      },
    });

    return NextResponse.json({
      success: true,
      tenantOverride: override,
    });
  });
}
