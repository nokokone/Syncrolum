export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const CreateCouponSchema = z.object({
  code: z.string().trim().min(2, 'Le code doit contenir au moins 2 caractères').toUpperCase(),
  discountType: z.enum(['PERCENTAGE', 'FIXED_AMOUNT']).default('PERCENTAGE'),
  discountValue: z.number().min(0.01, 'La remise doit être positive'),
  currency: z.string().length(3).default('XOF'),
  maxRedemptions: z.number().int().min(1).optional().nullable(),
  expiresAt: z.string().datetime().or(z.string().min(1)).optional().nullable(),
  active: z.boolean().default(true),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const coupons = await prisma.paymentCoupon.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      data: coupons,
      total: coupons.length,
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

    const parsed = CreateCouponSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('validation_error', 422, 'Données de code promo invalides');
    }

    const data = parsed.data;

    const existing = await prisma.paymentCoupon.findUnique({
      where: {
        organizationId_code: {
          organizationId: auth.organizationId,
          code: data.code,
        },
      },
    });

    if (existing) {
      return jsonError('code_conflict', 409, 'Ce code promo existe déjà dans cette organisation');
    }

    const coupon = await prisma.paymentCoupon.create({
      data: {
        organizationId: auth.organizationId,
        code: data.code,
        discountType: data.discountType,
        discountValue: data.discountValue,
        currency: data.currency,
        maxRedemptions: data.maxRedemptions || null,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        active: data.active,
      },
    });

    return NextResponse.json({ success: true, data: coupon }, { status: 201 });
  });
}
