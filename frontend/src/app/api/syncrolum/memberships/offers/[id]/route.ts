// GET, PATCH, DELETE /api/syncrolum/memberships/offers/[id]
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const UpdateOfferSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().trim().nullable().optional(),
  pricingType: z.enum(['FREE', 'ONE_TIME', 'RECURRING']).optional(),
  price: z.number().min(0).optional(),
  currency: z.string().optional(),
  customPriceDisplay: z.string().trim().nullable().optional(),
  isTestMode: z.boolean().optional(),
  published: z.boolean().optional(),
  checkoutPosterUrl: z.string().trim().nullable().optional(),
  checkoutLogoUrl: z.string().trim().nullable().optional(),
  requirePhone: z.boolean().optional(),
  requireAddress: z.boolean().optional(),
  termsType: z.enum(['NONE', 'REQUIRED', 'CUSTOM']).optional(),
  customTermsText: z.string().trim().nullable().optional(),
  productIds: z.array(z.string()).optional(),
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
    const offer = await prisma.courseOffer.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        products: {
          include: {
            course: true,
          },
        },
        upsells: {
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!offer) return jsonError('Offre introuvable.', 404);
    return NextResponse.json({ offer });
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

    const { id } = await params;
    const existing = await prisma.courseOffer.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('Offre introuvable.', 404);

    const body = await req.json().catch(() => null);
    const parsed = UpdateOfferSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    const { productIds, ...fields } = parsed.data;

    const updated = await prisma.courseOffer.update({
      where: { id },
      data: {
        ...(fields.title ? { title: fields.title } : {}),
        ...(fields.slug ? { slug: fields.slug } : {}),
        ...(fields.description !== undefined ? { description: fields.description } : {}),
        ...(fields.pricingType ? { pricingType: fields.pricingType } : {}),
        ...(fields.price !== undefined ? { price: fields.price } : {}),
        ...(fields.currency ? { currency: fields.currency } : {}),
        ...(fields.customPriceDisplay !== undefined
          ? { customPriceDisplay: fields.customPriceDisplay }
          : {}),
        ...(fields.isTestMode !== undefined ? { isTestMode: fields.isTestMode } : {}),
        ...(fields.published !== undefined ? { published: fields.published } : {}),
        ...(fields.checkoutPosterUrl !== undefined
          ? { checkoutPosterUrl: fields.checkoutPosterUrl }
          : {}),
        ...(fields.checkoutLogoUrl !== undefined
          ? { checkoutLogoUrl: fields.checkoutLogoUrl }
          : {}),
        ...(fields.requirePhone !== undefined ? { requirePhone: fields.requirePhone } : {}),
        ...(fields.requireAddress !== undefined ? { requireAddress: fields.requireAddress } : {}),
        ...(fields.termsType ? { termsType: fields.termsType } : {}),
        ...(fields.customTermsText !== undefined
          ? { customTermsText: fields.customTermsText }
          : {}),
      },
    });

    if (Array.isArray(productIds)) {
      await prisma.courseOfferProduct.deleteMany({ where: { offerId: id } });
      if (productIds.length > 0) {
        await prisma.courseOfferProduct.createMany({
          data: productIds.map((pId) => ({ offerId: id, courseId: pId })),
        });
      }
    }

    return NextResponse.json({ success: true, offer: updated });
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

    const { id } = await params;
    const existing = await prisma.courseOffer.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('Offre introuvable.', 404);

    await prisma.courseOffer.delete({ where: { id } });
    return NextResponse.json({ success: true, deletedId: id });
  });
}
