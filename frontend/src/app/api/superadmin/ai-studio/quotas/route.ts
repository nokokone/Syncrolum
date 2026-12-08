// GET, PATCH /api/superadmin/ai-studio/quotas
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSuperadmin } from '@/lib/server/middleware';
import { verifyCsrf } from '@/lib/server/auth';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { prisma } from '@/lib/server/prisma';
import { ensurePlanQuotasSeeded } from '@/lib/ai-studio/governance/quota-enforcer';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireSuperadmin(req.headers.get('authorization'));
    if (auth instanceof NextResponse) return auth;

    await ensurePlanQuotasSeeded();

    const quotas = await prisma.aIStudioPlanQuota.findMany({
      orderBy: { monthlyCredits: 'asc' },
    });

    return NextResponse.json({ quotas });
  });
}

const UpdatePlanQuotaSchema = z.object({
  planKey: z.string().min(1),
  label: z.string().min(1).optional(),
  monthlyCredits: z.number().int().min(0).optional(),
  maxProjects: z.number().int().min(1).optional(),
  maxPublishedPages: z.number().int().min(1).optional(),
  maxCustomDomains: z.number().int().min(0).optional(),
  maxStorageMb: z.number().int().min(10).optional(),
  maxCollaborators: z.number().int().min(1).optional(),
  isAiStudioIncluded: z.boolean().optional(),
});

export async function PATCH(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    // Fix E-03b : CSRF double-submit obligatoire sur mutation superadmin.
    const csrf = verifyCsrf(req);
    if (csrf) return csrf;
    const auth = await requireSuperadmin(req.headers.get('authorization'));
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = UpdatePlanQuotaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Données de quota invalides', issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const { planKey, ...updates } = parsed.data;

    const updated = await prisma.aIStudioPlanQuota.upsert({
      where: { planKey: planKey.toUpperCase() },
      update: {
        ...(updates.label !== undefined ? { label: updates.label } : {}),
        ...(updates.monthlyCredits !== undefined ? { monthlyCredits: updates.monthlyCredits } : {}),
        ...(updates.maxProjects !== undefined ? { maxProjects: updates.maxProjects } : {}),
        ...(updates.maxPublishedPages !== undefined
          ? { maxPublishedPages: updates.maxPublishedPages }
          : {}),
        ...(updates.maxCustomDomains !== undefined
          ? { maxCustomDomains: updates.maxCustomDomains }
          : {}),
        ...(updates.maxStorageMb !== undefined ? { maxStorageMb: updates.maxStorageMb } : {}),
        ...(updates.maxCollaborators !== undefined
          ? { maxCollaborators: updates.maxCollaborators }
          : {}),
        ...(updates.isAiStudioIncluded !== undefined
          ? { isAiStudioIncluded: updates.isAiStudioIncluded }
          : {}),
      },
      create: {
        planKey: planKey.toUpperCase(),
        label: updates.label || planKey,
        monthlyCredits: updates.monthlyCredits ?? 100,
        maxProjects: updates.maxProjects ?? 3,
        maxPublishedPages: updates.maxPublishedPages ?? 5,
        maxCustomDomains: updates.maxCustomDomains ?? 1,
        maxStorageMb: updates.maxStorageMb ?? 500,
        maxCollaborators: updates.maxCollaborators ?? 2,
        isAiStudioIncluded: updates.isAiStudioIncluded ?? true,
      },
    });

    return NextResponse.json({ success: true, quota: updated });
  });
}
