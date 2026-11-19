// GET    /api/syncrolum/products/[id]  — product detail with recent orders
// PATCH  /api/syncrolum/products/[id]  — update product
// DELETE /api/syncrolum/products/[id]  — delete product
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError, pickDefined } from '../../_helpers';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const product = await prisma.product.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });

    if (!product) return jsonError('NOT_FOUND', 404);
    return NextResponse.json({ product });
  });
}

const PatchBody = z.object({
  name: z.string().trim().min(1).max(150).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  priceCents: z.number().int().min(0).optional(),
  currency: z.string().trim().toUpperCase().min(3).max(4).optional(),
  isRecurring: z.boolean().optional(),
  stripePriceId: z.string().trim().max(100).nullable().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const existing = await prisma.product.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400);
    }

    const parsed = PatchBody.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const updateData = pickDefined(parsed.data);
    const product = await prisma.product.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ product });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const existing = await prisma.product.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    // Check if there are paid orders associated with this product
    const paidOrder = await prisma.order.findFirst({
      where: { productId: id, status: 'PAID' },
      select: { id: true },
    });
    if (paidOrder) {
      return NextResponse.json(
        {
          error: 'PRODUCT_HAS_PAID_ORDERS',
          message: 'Cannot delete product with existing completed orders.',
        },
        { status: 409 },
      );
    }

    await prisma.product.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true });
  });
}

