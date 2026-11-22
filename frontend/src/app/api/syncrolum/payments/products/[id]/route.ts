export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const PriceInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1).default('Prix Standard'),
  pricingType: z.enum(['ONETIME', 'RECURRING']).default('ONETIME'),
  amount: z.number().min(0),
  compareAtPrice: z.number().min(0).optional().nullable(),
  currency: z.string().length(3).default('XOF'),
  billingPeriod: z.enum(['MONTHLY', 'YEARLY', 'WEEKLY', 'QUARTERLY']).optional().nullable(),
  trialDays: z.number().int().min(0).optional().default(0),
});

const UpdateProductSchema = z.object({
  title: z.string().min(1).optional(),
  descriptionHtml: z.string().optional().nullable(),
  productType: z.enum(['PHYSICAL', 'DIGITAL']).optional(),
  includeInStore: z.boolean().optional(),
  collectionId: z.string().optional().nullable(),
  mediaUrls: z.array(z.string()).optional(),
  taxCode: z.string().optional().nullable(),
  taxBehavior: z.enum(['GLOBAL', 'INCLUSIVE', 'EXCLUSIVE']).optional(),
  sku: z.string().optional().nullable(),
  trackInventory: z.boolean().optional(),
  availableQty: z.number().int().min(0).optional(),
  digitalFiles: z
    .array(
      z.object({
        name: z.string(),
        url: z.string(),
        size: z.number().optional(),
        mimeType: z.string().optional(),
      }),
    )
    .max(10)
    .optional(),
  variants: z
    .array(
      z.object({
        name: z.string(),
        options: z.array(z.string()),
      }),
    )
    .optional(),
  prices: z.array(PriceInputSchema).optional(),
  seoTitle: z.string().optional().nullable(),
  seoDescription: z.string().optional().nullable(),
  handle: z.string().optional().nullable(),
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

    const product = await prisma.catalogProduct.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        prices: true,
        collection: true,
      },
    });

    if (!product) {
      return jsonError('product_not_found', 404, 'Produit introuvable');
    }

    return NextResponse.json({ success: true, data: product });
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

    const existing = await prisma.catalogProduct.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) {
      return jsonError('product_not_found', 404, 'Produit introuvable');
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError('invalid_json', 400, 'Format JSON invalide');
    }

    const parsed = UpdateProductSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('validation_error', 422, 'Données de produit invalides');
    }

    const data = parsed.data;
    const updatePayload: Prisma.CatalogProductUpdateInput = {};

    if (data.title !== undefined) updatePayload.title = data.title;
    if (data.descriptionHtml !== undefined) updatePayload.descriptionHtml = data.descriptionHtml;
    if (data.productType !== undefined) updatePayload.productType = data.productType;
    if (data.includeInStore !== undefined) updatePayload.includeInStore = data.includeInStore;
    if (data.collectionId !== undefined) {
      updatePayload.collection = data.collectionId
        ? { connect: { id: data.collectionId } }
        : { disconnect: true };
    }
    if (data.mediaUrls !== undefined)
      updatePayload.mediaUrls = data.mediaUrls as unknown as Prisma.InputJsonValue;
    if (data.taxCode !== undefined) updatePayload.taxCode = data.taxCode;
    if (data.taxBehavior !== undefined) updatePayload.taxBehavior = data.taxBehavior;
    if (data.sku !== undefined) updatePayload.sku = data.sku;
    if (data.trackInventory !== undefined) updatePayload.trackInventory = data.trackInventory;
    if (data.availableQty !== undefined) updatePayload.availableQty = data.availableQty;
    if (data.digitalFiles !== undefined)
      updatePayload.digitalFilesJson = data.digitalFiles as unknown as Prisma.InputJsonValue;
    if (data.variants !== undefined)
      updatePayload.variantsJson = data.variants as unknown as Prisma.InputJsonValue;
    if (data.seoTitle !== undefined) updatePayload.seoTitle = data.seoTitle;
    if (data.seoDescription !== undefined) updatePayload.seoDescription = data.seoDescription;
    if (data.handle !== undefined) updatePayload.handle = data.handle;

    if (data.prices && data.prices.length > 0) {
      await prisma.catalogProductPrice.deleteMany({
        where: { productId: id },
      });
      await prisma.catalogProductPrice.createMany({
        data: data.prices.map((p) => ({
          productId: id,
          name: p.name,
          pricingType: p.pricingType,
          amount: p.amount,
          compareAtPrice: p.compareAtPrice ?? null,
          currency: p.currency,
          billingPeriod: p.billingPeriod ?? null,
          trialDays: p.trialDays ?? 0,
        })),
      });
    }

    const updated = await prisma.catalogProduct.update({
      where: { id },
      data: updatePayload,
      include: {
        prices: true,
        collection: true,
      },
    });

    return NextResponse.json({ success: true, data: updated });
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

    const existing = await prisma.catalogProduct.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) {
      return jsonError('product_not_found', 404, 'Produit introuvable');
    }

    await prisma.catalogProduct.delete({ where: { id } });

    return NextResponse.json({ success: true, deletedId: id });
  });
}
