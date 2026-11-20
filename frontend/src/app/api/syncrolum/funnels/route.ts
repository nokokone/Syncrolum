export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';
import {
  FUNNEL_TEMPLATES,
  type FunnelType,
  instantiateFunnelFromTemplate,
} from '@/lib/syncrolum/funnels/funnel-templates';

const CreateFunnelSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  templateKey: z.string().optional(),
  slug: z.string().trim().min(1).max(120).optional(),
  type: z.string().optional(),
  useTemplate: z.boolean().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const funnels = await prisma.funnel.findMany({
      where: { organizationId: auth.organizationId },
      include: {
        steps: {
          select: { id: true, name: true, slug: true, stepType: true, position: true },
          orderBy: { position: 'asc' },
        },
        _count: {
          select: { steps: true, events: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Aggregate overall views & revenue per funnel
    const funnelIds = funnels.map((f) => f.id);
    const revenueAggregates = await prisma.funnelEvent.groupBy({
      by: ['funnelId'],
      where: {
        funnelId: { in: funnelIds },
        eventType: 'PURCHASE',
      },
      _sum: { revenueXof: true },
      _count: { id: true },
    });

    const viewsAggregates = await prisma.funnelEvent.groupBy({
      by: ['funnelId'],
      where: {
        funnelId: { in: funnelIds },
        eventType: 'VIEW',
      },
      _count: { id: true },
    });

    const revenueMap = new Map<string, number>();
    const purchasesMap = new Map<string, number>();
    for (const r of revenueAggregates) {
      revenueMap.set(r.funnelId, r._sum.revenueXof ?? 0);
      purchasesMap.set(r.funnelId, r._count.id);
    }

    const viewsMap = new Map<string, number>();
    for (const v of viewsAggregates) {
      viewsMap.set(v.funnelId, v._count.id);
    }

    const items = funnels.map((f) => {
      const totalViews = viewsMap.get(f.id) ?? 0;
      const totalPurchases = purchasesMap.get(f.id) ?? 0;
      const totalRevenueXof = revenueMap.get(f.id) ?? 0;
      const conversionRate = totalViews > 0 ? (totalPurchases / totalViews) * 100 : 0;

      return {
        id: f.id,
        name: f.name,
        slug: f.slug,
        type: f.type,
        status: f.status,
        customDomain: f.customDomain,
        stepCount: f._count.steps,
        totalViews,
        totalPurchases,
        totalRevenueXof,
        conversionRate: Math.round(conversionRate * 10) / 10,
        createdAt: f.createdAt.toISOString(),
        updatedAt: f.updatedAt.toISOString(),
        steps: f.steps,
      };
    });

    return NextResponse.json({
      funnels: items,
      availableTemplates: Object.values(FUNNEL_TEMPLATES).map((t) => ({
        key: t.key,
        name: t.name,
        description: t.description,
        badge: t.badge,
        stepCount: t.steps.length,
      })),
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    let bodyJson: unknown;
    try {
      bodyJson = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400);
    }

    const parsed = CreateFunnelSchema.safeParse(bodyJson);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 422, 'Données de tunnel invalides.');
    }

    const rawType = parsed.data.templateKey || parsed.data.type || 'SALES';
    const effectiveType = (rawType in FUNNEL_TEMPLATES ? rawType : 'SALES') as FunnelType;
    const templateDef = FUNNEL_TEMPLATES[effectiveType];

    const name = parsed.data.name?.trim() || templateDef?.name || 'Nouveau Tunnel de Vente';

    const useTemplate =
      parsed.data.useTemplate !== undefined
        ? parsed.data.useTemplate
        : Boolean(parsed.data.templateKey || !parsed.data.slug);

    const baseSlug =
      parsed.data.slug?.trim() ||
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    // Check slug collision within the organization
    const existing = await prisma.funnel.findFirst({
      where: { organizationId: auth.organizationId, slug: baseSlug },
    });
    const finalSlug = existing ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

    if (useTemplate && templateDef) {
      const funnel = await instantiateFunnelFromTemplate({
        prisma,
        organizationId: auth.organizationId,
        templateKey: effectiveType,
        name,
        customSlug: finalSlug,
      });

      return NextResponse.json({ ok: true, funnel }, { status: 201 });
    }

    // Manual blank funnel creation with a clean default first step
    const funnel = await prisma.funnel.create({
      data: {
        organizationId: auth.organizationId,
        name,
        slug: finalSlug,
        type: effectiveType,
        status: 'DRAFT',
        steps: {
          create: {
            name: 'Page Principale',
            slug: 'accueil',
            stepType: effectiveType === 'LEAD_GEN' ? 'OPTIN' : 'SALES',
            position: 0,
            contentJson: [],
          },
        },
      },
      include: {
        steps: true,
      },
    });

    return NextResponse.json({ ok: true, funnel }, { status: 201 });
  });
}
