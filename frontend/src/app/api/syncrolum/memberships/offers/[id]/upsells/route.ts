// POST, DELETE /api/syncrolum/memberships/offers/[id]/upsells — Manage offer upsells
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

const CreateUpsellSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().optional(),
  price: z.number().min(0).default(0),
  currency: z.string().default('XOF'),
  targetProductTitle: z.string().trim().optional(),
  bannerUrl: z.string().trim().nullable().optional(),
  order: z.number().int().default(0),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const offer = await prisma.courseOffer.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!offer) return jsonError('Offre introuvable.', 404);

    const body = await req.json().catch(() => null);
    const parsed = CreateUpsellSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    const upsell = await prisma.courseOfferUpsell.create({
      data: {
        offerId: offer.id,
        title: parsed.data.title,
        description: parsed.data.description || null,
        price: parsed.data.price,
        currency: parsed.data.currency,
        targetProductTitle: parsed.data.targetProductTitle || null,
        bannerUrl: parsed.data.bannerUrl || null,
        order: parsed.data.order,
      },
    });

    return NextResponse.json({ success: true, upsell });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const upsellId = searchParams.get('upsellId');
    if (!upsellId) return jsonError('upsellId requis.', 400);

    const upsell = await prisma.courseOfferUpsell.findFirst({
      where: { id: upsellId, offerId: id, offer: { organizationId: auth.organizationId } },
    });
    if (!upsell) return jsonError('Upsell introuvable.', 404);

    await prisma.courseOfferUpsell.delete({ where: { id: upsellId } });
    return NextResponse.json({ success: true, deletedId: upsellId });
  });
}
