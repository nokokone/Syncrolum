export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;

    const original = await prisma.catalogProduct.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: { prices: true },
    });

    if (!original) {
      return jsonError('product_not_found', 404, 'Produit original introuvable');
    }

    const duplicated = await prisma.catalogProduct.create({
      data: {
        organizationId: auth.organizationId,
        title: `${original.title} (Copie)`,
        descriptionHtml: original.descriptionHtml,
        productType: original.productType,
        includeInStore: original.includeInStore,
        collectionId: original.collectionId,
        mediaUrls: original.mediaUrls ?? [],
        taxCode: original.taxCode,
        taxBehavior: original.taxBehavior,
        sku: original.sku ? `${original.sku}-COPY` : null,
        trackInventory: original.trackInventory,
        availableQty: original.availableQty,
        digitalFilesJson: original.digitalFilesJson ?? [],
        variantsJson: original.variantsJson ?? [],
        seoTitle: original.seoTitle,
        seoDescription: original.seoDescription,
        handle: original.handle ? `${original.handle}-copie` : null,
        prices: {
          create: original.prices.map((p) => ({
            name: p.name,
            pricingType: p.pricingType,
            amount: p.amount,
            compareAtPrice: p.compareAtPrice,
            currency: p.currency,
            billingPeriod: p.billingPeriod,
            trialDays: p.trialDays,
          })),
        },
      },
      include: {
        prices: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Produit dupliqué avec succès',
        data: duplicated,
      },
      { status: 201 },
    );
  });
}
