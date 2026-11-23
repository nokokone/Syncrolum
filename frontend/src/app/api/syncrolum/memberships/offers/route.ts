// GET, POST /api/syncrolum/memberships/offers — Course Offers & Checkout
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

const CreateOfferSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().optional(),
  pricingType: z.enum(['FREE', 'ONE_TIME', 'RECURRING']).default('FREE'),
  price: z.number().min(0).default(0),
  currency: z.string().default('XOF'),
  customPriceDisplay: z.string().trim().nullable().optional(),
  isTestMode: z.boolean().default(false),
  productIds: z.array(z.string()).default([]),
  checkoutPosterUrl: z.string().trim().nullable().optional(),
  checkoutLogoUrl: z.string().trim().nullable().optional(),
  requirePhone: z.boolean().default(false),
  requireAddress: z.boolean().default(false),
  termsType: z.enum(['NONE', 'REQUIRED', 'CUSTOM']).default('NONE'),
  customTermsText: z.string().trim().nullable().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const offers = await prisma.courseOffer.findMany({
      where: { organizationId: auth.organizationId },
      include: {
        products: {
          include: {
            course: {
              select: { id: true, title: true, slug: true, thumbnailUrl: true, published: true },
            },
          },
        },
        upsells: {
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ offers });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = CreateOfferSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.message, 400);

    const baseSlug = slugify(parsed.data.title) || 'offre';
    let slug = baseSlug;
    let counter = 1;
    while (await prisma.courseOffer.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${counter++}`;
    }

    const offer = await prisma.courseOffer.create({
      data: {
        organizationId: auth.organizationId,
        title: parsed.data.title,
        slug,
        description: parsed.data.description || null,
        pricingType: parsed.data.pricingType,
        price: parsed.data.price,
        currency: parsed.data.currency,
        customPriceDisplay: parsed.data.customPriceDisplay || null,
        isTestMode: parsed.data.isTestMode,
        checkoutPosterUrl: parsed.data.checkoutPosterUrl || null,
        checkoutLogoUrl: parsed.data.checkoutLogoUrl || null,
        requirePhone: parsed.data.requirePhone,
        requireAddress: parsed.data.requireAddress,
        termsType: parsed.data.termsType,
        customTermsText: parsed.data.customTermsText || null,
        published: true,
        products: {
          create: parsed.data.productIds.map((pId) => ({
            courseId: pId,
          })),
        },
      },
      include: {
        products: {
          include: {
            course: {
              select: { id: true, title: true, slug: true, thumbnailUrl: true },
            },
          },
        },
      },
    });

    return NextResponse.json({ success: true, offer });
  });
}
