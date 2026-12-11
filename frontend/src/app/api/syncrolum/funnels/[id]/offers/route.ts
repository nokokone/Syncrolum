export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const CreateOfferSchema = z.object({
  stepId: z.string().uuid().optional(),
  funnelStepId: z.string().uuid().optional(),
  offerType: z.enum(['MAIN', 'ORDER_BUMP', 'UPSELL', 'DOWNSELL', 'SUBSCRIPTION']).optional(),
  type: z.enum(['MAIN', 'ORDER_BUMP', 'UPSELL', 'DOWNSELL', 'SUBSCRIPTION']).optional(),
  title: z.string().trim().min(1).max(120).optional(),
  name: z.string().trim().min(1).max(120).optional(),
  headline: z.string().trim().max(255).optional(),
  description: z.string().trim().max(1000).optional(),
  priceXof: z.number().int().min(0).max(10_000_000),
  compareAtXof: z.number().int().min(0).max(10_000_000).optional(),
  billingCycle: z.enum(['ONE_TIME', 'MONTHLY', 'YEARLY']).default('ONE_TIME'),
  courseId: z.string().uuid().nullable().optional(),
  applyTag: z.string().trim().max(80).nullable().optional(),
});

const UpdateOfferSchema = z.object({
  offerId: z.string().uuid().optional(),
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(120).optional(),
  name: z.string().trim().min(1).max(120).optional(),
  offerType: z.enum(['MAIN', 'ORDER_BUMP', 'UPSELL', 'DOWNSELL', 'SUBSCRIPTION']).optional(),
  type: z.enum(['MAIN', 'ORDER_BUMP', 'UPSELL', 'DOWNSELL', 'SUBSCRIPTION']).optional(),
  headline: z.string().trim().max(255).nullable().optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  priceXof: z.number().int().min(0).max(10_000_000).optional(),
  compareAtXof: z.number().int().min(0).max(10_000_000).nullable().optional(),
  billingCycle: z.enum(['ONE_TIME', 'MONTHLY', 'YEARLY']).optional(),
  courseId: z.string().uuid().nullable().optional(),
  applyTag: z.string().trim().max(80).nullable().optional(),
});

const DeleteOfferSchema = z.object({
  offerId: z.string().uuid().optional(),
  id: z.string().uuid().optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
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

    const parsed = CreateOfferSchema.safeParse(bodyJson);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 422, "Données de l'offre invalides.");
    }

    const stepId = parsed.data.stepId || parsed.data.funnelStepId;
    const offerType = parsed.data.offerType || parsed.data.type || 'MAIN';
    const title = parsed.data.title || parsed.data.name;
    const { description, priceXof, billingCycle, courseId, applyTag } = parsed.data;

    if (!stepId || !title) {
      return jsonError('VALIDATION_FAILED', 422, "Étape et nom de l'offre requis.");
    }

    // Verify step belongs to funnel
    const step = await prisma.funnelStep.findFirst({
      where: { id: stepId, funnelId },
      select: { id: true },
    });
    if (!step) {
      return jsonError('STEP_NOT_FOUND', 404, 'Étape introuvable dans ce tunnel.');
    }

    // If courseId provided, verify course belongs to this organization
    if (courseId) {
      const course = await prisma.course.findFirst({
        where: { id: courseId, organizationId: auth.organizationId },
        select: { id: true },
      });
      if (!course) {
        return jsonError('COURSE_NOT_FOUND', 404, 'Formation introuvable dans votre organisation.');
      }
    }

    const offer = await prisma.funnelOffer.create({
      data: {
        stepId,
        offerType,
        title,
        description: description ?? null,
        priceXof,
        billingCycle,
        courseId: courseId ?? null,
        applyTag: applyTag ?? null,
      },
    });

    const normalizedOffer = {
      ...offer,
      name: offer.title,
      title: offer.title,
      type: offer.offerType,
      offerType: offer.offerType,
    };

    return NextResponse.json({ ok: true, offer: normalizedOffer }, { status: 201 });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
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

    const parsed = UpdateOfferSchema.safeParse(bodyJson);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 422, 'Données de mise à jour invalides.');
    }

    const offerId = parsed.data.offerId || parsed.data.id;
    const title = parsed.data.title || parsed.data.name;
    const offerType = parsed.data.offerType || parsed.data.type;
    const { description, priceXof, billingCycle, courseId, applyTag } = parsed.data;

    if (!offerId) {
      return jsonError('VALIDATION_FAILED', 422, "Identifiant d'offre manquant.");
    }

    const currentOffer = await prisma.funnelOffer.findFirst({
      where: { id: offerId, step: { funnelId } },
      select: { id: true },
    });
    if (!currentOffer) {
      return jsonError('OFFER_NOT_FOUND', 404, 'Offre introuvable dans ce tunnel.');
    }

    // Isolation : la formation liée doit appartenir à l'organisation (comme au POST).
    if (courseId) {
      const course = await prisma.course.findFirst({
        where: { id: courseId, organizationId: auth.organizationId },
        select: { id: true },
      });
      if (!course) {
        return jsonError('COURSE_NOT_FOUND', 404, 'Formation introuvable dans votre organisation.');
      }
    }

    const updateData: Prisma.FunnelOfferUpdateInput = {};
    if (title) updateData.title = title;
    if (offerType) updateData.offerType = offerType;
    if (description !== undefined) updateData.description = description;
    if (priceXof !== undefined) updateData.priceXof = priceXof;
    if (billingCycle) updateData.billingCycle = billingCycle;
    if (courseId !== undefined)
      updateData.course = courseId ? { connect: { id: courseId } } : { disconnect: true };
    if (applyTag !== undefined) updateData.applyTag = applyTag;

    const updated = await prisma.funnelOffer.update({
      where: { id: offerId },
      data: updateData,
    });

    const normalizedOffer = {
      ...updated,
      name: updated.title,
      title: updated.title,
      type: updated.offerType,
      offerType: updated.offerType,
    };

    return NextResponse.json({ ok: true, offer: normalizedOffer });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    const { id: funnelId } = await params;

    const funnel = await prisma.funnel.findFirst({
      where: { id: funnelId, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!funnel) {
      return jsonError('FUNNEL_NOT_FOUND', 404, 'Tunnel introuvable.');
    }

    const queryOfferId =
      req.nextUrl.searchParams.get('offerId') || req.nextUrl.searchParams.get('id');
    let offerId: string | null = queryOfferId;

    if (!offerId) {
      try {
        const bodyJson = await req.json();
        const parsed = DeleteOfferSchema.safeParse(bodyJson);
        if (parsed.success) {
          offerId = parsed.data.offerId || parsed.data.id || null;
        }
      } catch {
        // body optional if in query
      }
    }

    if (!offerId) {
      return jsonError('VALIDATION_FAILED', 422, "Identifiant d'offre manquant.");
    }

    await prisma.funnelOffer.deleteMany({
      where: { id: offerId, step: { funnelId } },
    });

    return NextResponse.json({ ok: true });
  });
}
