export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const STEP_TYPES = [
  'OPTIN',
  'PRESENTATION',
  'SALES',
  'SALES_PAGE',
  'CHECKOUT',
  'UPSELL',
  'DOWNSELL',
  'WEBINAR',
  'WAITING_ROOM',
  'BOOKING',
  'THANK_YOU',
] as const;

function normalizeStepType(raw?: string): string {
  if (!raw) return 'OPTIN';
  if (raw === 'SALES_PAGE') return 'SALES';
  if (raw === 'WAITING_ROOM') return 'WEBINAR';
  return raw;
}

const CreateStepSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(1).max(120),
  stepType: z.enum(STEP_TYPES).optional(),
  type: z.enum(STEP_TYPES).optional(),
  position: z.number().int().min(0).optional(),
  orderIndex: z.number().int().min(0).optional(),
  contentJson: z.unknown().optional(),
});

const UpdateStepSchema = z.object({
  stepId: z.string().uuid(),
  name: z.string().trim().min(1).max(120).optional(),
  slug: z.string().trim().min(1).max(120).optional(),
  stepType: z.enum(STEP_TYPES).optional(),
  type: z.enum(STEP_TYPES).optional(),
  position: z.number().int().min(0).optional(),
  orderIndex: z.number().int().min(0).optional(),
  contentJson: z.unknown().optional(),
  abTestEnabled: z.boolean().optional(),
  variantBJson: z.unknown().optional(),
  abSplitPercent: z.number().int().min(0).max(100).optional(),
  nextStepId: z.string().uuid().nullable().optional(),
  altStepId: z.string().uuid().nullable().optional(),
  declareWinner: z.enum(['A', 'B']).optional(),
});

const DeleteStepSchema = z.object({
  stepId: z.string().uuid(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id: funnelId } = await params;

    const funnel = await prisma.funnel.findFirst({
      where: { id: funnelId, organizationId: auth.organizationId },
      include: { steps: { select: { position: true } } },
    });
    if (!funnel) {
      return jsonError('FUNNEL_NOT_FOUND', 404, 'Tunnel introuvable.');
    }

    let bodyJson: unknown;
    try {
      bodyJson = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400);
    }

    const parsed = CreateStepSchema.safeParse(bodyJson);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 422, "Données de l'étape invalides.");
    }

    const {
      name,
      slug,
      stepType: rawStepType,
      type: rawType,
      position: rawPosition,
      orderIndex: rawOrderIndex,
      contentJson,
    } = parsed.data;

    const stepType = normalizeStepType(rawStepType || rawType);
    const finalPosition = rawPosition ?? rawOrderIndex ?? funnel.steps.length;

    // Check slug collision within this funnel
    const collision = await prisma.funnelStep.findFirst({
      where: { funnelId, slug },
    });
    const finalSlug = collision ? `${slug}-${Date.now().toString(36).slice(-4)}` : slug;

    const step = await prisma.funnelStep.create({
      data: {
        funnelId,
        name,
        slug: finalSlug,
        stepType,
        position: finalPosition,
        contentJson: (contentJson as Prisma.InputJsonValue) ?? [],
      },
    });

    const normalizedStep = {
      ...step,
      type: step.stepType,
      stepType: step.stepType,
      orderIndex: step.position,
      position: step.position,
      abTrafficSplit: step.abSplitPercent,
      abSplitPercent: step.abSplitPercent,
      offers: [],
    };

    return NextResponse.json({ ok: true, step: normalizedStep }, { status: 201 });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id: funnelId } = await params;

    const funnel = await prisma.funnel.findFirst({
      where: { id: funnelId, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!funnel) {
      return jsonError('FUNNEL_NOT_FOUND', 404, 'Tunnel introuvable.');
    }

    let bodyJson: unknown;
    try {
      bodyJson = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400);
    }

    const parsed = UpdateStepSchema.safeParse(bodyJson);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 422, 'Données de mise à jour invalides.');
    }

    const {
      stepId,
      name,
      slug,
      stepType: rawStepType,
      type: rawType,
      position: rawPosition,
      orderIndex: rawOrderIndex,
      contentJson,
      abTestEnabled,
      variantBJson,
      abSplitPercent,
      nextStepId,
      altStepId,
      declareWinner,
    } = parsed.data;

    const stepType = rawStepType || rawType ? normalizeStepType(rawStepType || rawType) : undefined;
    const position = rawPosition ?? rawOrderIndex;

    const currentStep = await prisma.funnelStep.findFirst({
      where: { id: stepId, funnelId },
    });
    if (!currentStep) {
      return jsonError('STEP_NOT_FOUND', 404, 'Étape introuvable dans ce tunnel.');
    }

    // Action A/B : Déclarer gagnante
    if (declareWinner) {
      let finalContent = currentStep.contentJson;
      if (declareWinner === 'B' && currentStep.variantBJson) {
        finalContent = currentStep.variantBJson;
      }

      const updated = await prisma.funnelStep.update({
        where: { id: stepId },
        data: {
          contentJson: finalContent as Prisma.InputJsonValue,
          variantBJson: Prisma.JsonNull,
          abTestEnabled: false,
        },
      });

      const normalizedStep = {
        ...updated,
        type: updated.stepType,
        stepType: updated.stepType,
        orderIndex: updated.position,
        position: updated.position,
        abTrafficSplit: updated.abSplitPercent,
        abSplitPercent: updated.abSplitPercent,
      };

      return NextResponse.json({ ok: true, step: normalizedStep });
    }

    // Standard update
    const updateData: Prisma.FunnelStepUpdateInput = {};
    if (name) updateData.name = name;
    if (slug) updateData.slug = slug;
    if (stepType) updateData.stepType = stepType;
    if (position !== undefined) updateData.position = position;
    if (contentJson !== undefined) updateData.contentJson = contentJson as Prisma.InputJsonValue;
    if (abTestEnabled !== undefined) updateData.abTestEnabled = abTestEnabled;
    if (variantBJson !== undefined) updateData.variantBJson = variantBJson as Prisma.InputJsonValue;
    if (abSplitPercent !== undefined) updateData.abSplitPercent = abSplitPercent;
    if (nextStepId !== undefined) updateData.nextStepId = nextStepId;
    if (altStepId !== undefined) updateData.altStepId = altStepId;

    const updated = await prisma.funnelStep.update({
      where: { id: stepId },
      data: updateData,
    });

    const normalizedStep = {
      ...updated,
      type: updated.stepType,
      stepType: updated.stepType,
      orderIndex: updated.position,
      position: updated.position,
      abTrafficSplit: updated.abSplitPercent,
      abSplitPercent: updated.abSplitPercent,
    };

    return NextResponse.json({ ok: true, step: normalizedStep });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id: funnelId } = await params;

    const funnel = await prisma.funnel.findFirst({
      where: { id: funnelId, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!funnel) {
      return jsonError('FUNNEL_NOT_FOUND', 404, 'Tunnel introuvable.');
    }

    const queryStepId = req.nextUrl.searchParams.get('stepId');
    let stepId = queryStepId;

    if (!stepId) {
      try {
        const bodyJson = await req.json();
        const parsed = DeleteStepSchema.safeParse(bodyJson);
        if (parsed.success) {
          stepId = parsed.data.stepId;
        }
      } catch {
        // body optional if in query
      }
    }

    if (!stepId) {
      return jsonError('VALIDATION_FAILED', 422, "Identifiant d'étape manquant.");
    }

    await prisma.funnelStep.deleteMany({
      where: { id: stepId, funnelId },
    });

    return NextResponse.json({ ok: true });
  });
}
