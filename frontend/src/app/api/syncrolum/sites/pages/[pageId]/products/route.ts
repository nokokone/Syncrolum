// GET  /api/syncrolum/sites/pages/[pageId]/products — list products attached to page
// POST /api/syncrolum/sites/pages/[pageId]/products — attach CatalogProduct
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

const AttachBody = z.object({
  productId: z.string().trim().min(1),
  priceId: z.string().trim().optional(),
  displayPriceOverride: z.number().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ pageId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { pageId } = await params;

    const page = await prisma.sitePage.findFirst({
      where: {
        id: pageId,
        OR: [
          { organizationId: auth.organizationId },
          { project: { organizationId: auth.organizationId } },
          { site: { organizationId: auth.organizationId } },
        ],
      },
    });
    if (!page) return jsonError('NOT_FOUND', 404);

    const items = await prisma.sitePageProduct.findMany({
      where: { pageId },
      include: {
        product: { select: { id: true, title: true, productType: true, mediaUrls: true } },
        price: { select: { id: true, name: true, amount: true, currency: true } },
      },
    });

    return NextResponse.json({ items });
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ pageId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { pageId } = await params;

    const page = await prisma.sitePage.findFirst({
      where: {
        id: pageId,
        OR: [
          { organizationId: auth.organizationId },
          { project: { organizationId: auth.organizationId } },
          { site: { organizationId: auth.organizationId } },
        ],
      },
    });
    if (!page) return jsonError('NOT_FOUND', 404);

    const json = await req.json().catch(() => null);
    const parsed = AttachBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const product = await prisma.catalogProduct.findFirst({
      where: { id: parsed.data.productId, organizationId: auth.organizationId },
    });
    if (!product) return jsonError('PRODUCT_NOT_FOUND', 404);

    const item = await prisma.sitePageProduct.create({
      data: {
        pageId,
        productId: parsed.data.productId,
        priceId: parsed.data.priceId || null,
        displayPriceOverride: parsed.data.displayPriceOverride ?? null,
      },
      include: {
        product: { select: { id: true, title: true, productType: true } },
        price: { select: { id: true, name: true, amount: true, currency: true } },
      },
    });

    return NextResponse.json({ ok: true, item }, { status: 201 });
  });
}
