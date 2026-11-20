export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const UpdateFunnelSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  slug: z.string().trim().min(2).max(120).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
  customDomain: z.string().trim().max(255).nullable().optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const funnel = await prisma.funnel.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        organization: {
          select: { id: true, name: true, slug: true },
        },
        steps: {
          orderBy: { position: 'asc' },
          include: {
            offers: {
              orderBy: { createdAt: 'asc' },
            },
          },
        },
      },
    });

    if (!funnel) {
      return jsonError('FUNNEL_NOT_FOUND', 404, 'Tunnel introuvable.');
    }

    const normalizedFunnel = {
      ...funnel,
      steps: funnel.steps.map((st) => ({
        ...st,
        type: st.stepType,
        stepType: st.stepType,
        orderIndex: st.position,
        position: st.position,
        abTrafficSplit: st.abSplitPercent,
        abSplitPercent: st.abSplitPercent,
        offers: st.offers.map((o) => ({
          ...o,
          name: o.title,
          title: o.title,
          type: o.offerType,
          offerType: o.offerType,
        })),
      })),
    };

    return NextResponse.json({ funnel: normalizedFunnel });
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

    const { id } = await params;

    const existing = await prisma.funnel.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!existing) {
      return jsonError('FUNNEL_NOT_FOUND', 404, 'Tunnel introuvable.');
    }

    let bodyJson: unknown;
    try {
      bodyJson = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400);
    }

    const parsed = UpdateFunnelSchema.safeParse(bodyJson);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 422, 'Données de mise à jour invalides.');
    }

    const { name, slug, status, customDomain, settings } = parsed.data;

    // Check slug collision if slug changed
    if (slug) {
      const collision = await prisma.funnel.findFirst({
        where: {
          organizationId: auth.organizationId,
          slug,
          NOT: { id },
        },
      });
      if (collision) {
        return jsonError(
          'SLUG_ALREADY_EXISTS',
          409,
          'Ce slug est déjà utilisé par un autre tunnel.',
        );
      }
    }

    const updated = await prisma.funnel.update({
      where: { id },
      data: {
        ...(name ? { name } : {}),
        ...(slug ? { slug } : {}),
        ...(status ? { status } : {}),
        ...(customDomain !== undefined ? { customDomain } : {}),
        ...(settings !== undefined ? { settings: settings as Prisma.InputJsonValue } : {}),
      },
    });

    return NextResponse.json({ ok: true, funnel: updated });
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

    const { id } = await params;

    const existing = await prisma.funnel.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!existing) {
      return jsonError('FUNNEL_NOT_FOUND', 404, 'Tunnel introuvable.');
    }

    await prisma.funnel.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true });
  });
}
