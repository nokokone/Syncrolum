export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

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

const CreateProductSchema = z.object({
  title: z.string().min(1, 'Le titre du produit est requis'),
  descriptionHtml: z.string().optional().nullable(),
  productType: z.enum(['PHYSICAL', 'DIGITAL']).default('PHYSICAL'),
  includeInStore: z.boolean().default(true),
  collectionId: z.string().optional().nullable(),
  mediaUrls: z.array(z.string()).default([]),
  taxCode: z.string().optional().nullable(),
  taxBehavior: z.enum(['GLOBAL', 'INCLUSIVE', 'EXCLUSIVE']).default('GLOBAL'),
  sku: z.string().optional().nullable(),
  trackInventory: z.boolean().default(false),
  availableQty: z.number().int().min(0).default(0),
  digitalFiles: z
    .array(
      z.object({
        name: z.string(),
        url: z.string(),
        size: z.number().optional(),
        mimeType: z.string().optional(),
      }),
    )
    .max(10, 'Maximum 10 fichiers numériques autorisés')
    .default([]),
  variants: z
    .array(
      z.object({
        name: z.string(),
        options: z.array(z.string()),
      }),
    )
    .default([]),
  prices: z.array(PriceInputSchema).min(1, 'Au moins un tarif est requis'),
  seoTitle: z.string().optional().nullable(),
  seoDescription: z.string().optional().nullable(),
  handle: z.string().optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const search = url.searchParams.get('search')?.trim();
    const productType = url.searchParams.get('productType');
    const collectionId = url.searchParams.get('collectionId');

    const where: Prisma.CatalogProductWhereInput = {
      organizationId: auth.organizationId,
    };

    if (productType && (productType === 'PHYSICAL' || productType === 'DIGITAL')) {
      where.productType = productType;
    }
    if (collectionId) {
      where.collectionId = collectionId;
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
      ];
    }

    const products = await prisma.catalogProduct.findMany({
      where,
      include: {
        prices: {
          orderBy: { amount: 'asc' },
        },
        collection: {
          select: { id: true, name: true, slug: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      data: products,
      total: products.length,
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError('invalid_json', 400, 'Format JSON invalide');
    }

    const parsed = CreateProductSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('validation_error', 422, 'Données de produit invalides');
    }

    const data = parsed.data;

    const product = await prisma.catalogProduct.create({
      data: {
        organizationId: auth.organizationId,
        title: data.title,
        descriptionHtml: data.descriptionHtml || null,
        productType: data.productType,
        includeInStore: data.includeInStore,
        collectionId: data.collectionId || null,
        mediaUrls: data.mediaUrls as unknown as Prisma.InputJsonValue,
        taxCode: data.taxCode || null,
        taxBehavior: data.taxBehavior,
        sku: data.sku || null,
        trackInventory: data.trackInventory,
        availableQty: data.availableQty,
        digitalFilesJson: data.digitalFiles as unknown as Prisma.InputJsonValue,
        variantsJson: data.variants as unknown as Prisma.InputJsonValue,
        seoTitle: data.seoTitle || null,
        seoDescription: data.seoDescription || null,
        handle: data.handle || null,
        prices: {
          create: data.prices.map((p) => ({
            name: p.name,
            pricingType: p.pricingType,
            amount: p.amount,
            compareAtPrice: p.compareAtPrice ?? null,
            currency: p.currency,
            billingPeriod: p.billingPeriod ?? null,
            trialDays: p.trialDays ?? 0,
          })),
        },
      },
      include: {
        prices: true,
        collection: true,
      },
    });

    return NextResponse.json({ success: true, data: product }, { status: 201 });
  });
}
