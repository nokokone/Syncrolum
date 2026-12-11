export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { findForeignRef, foreignRefMessage } from '@/lib/server/tenant/ownership';

const CreateSubscriptionSchema = z.object({
  contactId: z.string().min(1, 'Le contact client est requis'),
  productId: z.string().min(1, 'Le produit récurrent est requis'),
  priceId: z.string().min(1, 'Le tarif d abonnement est requis'),
  provider: z.string().default('BICTORYS'),
  startDate: z.string().datetime().or(z.string().min(1)).optional(),
  couponCode: z.string().optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const statusParam = url.searchParams.get('status') || 'ALL';

    const where: Prisma.CustomerSubscriptionWhereInput = {
      organizationId: auth.organizationId,
    };

    if (statusParam !== 'ALL') {
      where.status = statusParam;
    }

    const subscriptions = await prisma.customerSubscription.findMany({
      where,
      include: {
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            company: true,
          },
        },
        product: {
          select: {
            id: true,
            title: true,
            productType: true,
          },
        },
        price: {
          select: {
            id: true,
            name: true,
            amount: true,
            currency: true,
            billingPeriod: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      data: subscriptions,
      total: subscriptions.length,
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: true });
    if (auth instanceof NextResponse) return auth;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError('invalid_json', 400, 'Format JSON invalide');
    }

    const parsed = CreateSubscriptionSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('validation_error', 422, 'Données d abonnement invalides');
    }

    const data = parsed.data;

    // Isolation : le contact abonné doit appartenir à l'organisation (sa fiche
    // complète est renvoyée dans la réponse).
    const foreign = await findForeignRef(auth.organizationId, { contactId: data.contactId });
    if (foreign) return jsonError('invalid_reference', 400, foreignRefMessage(foreign));

    const price = await prisma.catalogProductPrice.findFirst({
      where: {
        id: data.priceId,
        productId: data.productId,
        product: { organizationId: auth.organizationId },
      },
      include: { product: true },
    });

    if (!price) {
      return jsonError(
        'price_not_found',
        404,
        'Tarif ou produit introuvable dans cette organisation',
      );
    }

    let finalAmount = price.amount;
    if (data.couponCode) {
      const coupon = await prisma.paymentCoupon.findFirst({
        where: {
          organizationId: auth.organizationId,
          code: data.couponCode,
          active: true,
        },
      });
      if (coupon) {
        if (coupon.discountType === 'PERCENTAGE') {
          finalAmount = Math.max(0, finalAmount * (1 - coupon.discountValue / 100));
        } else {
          finalAmount = Math.max(0, finalAmount - coupon.discountValue);
        }
      }
    }

    const startDate = data.startDate ? new Date(data.startDate) : new Date();
    const nextBillingDate = new Date(startDate);
    if (price.billingPeriod === 'YEARLY') {
      nextBillingDate.setFullYear(nextBillingDate.getFullYear() + 1);
    } else if (price.billingPeriod === 'WEEKLY') {
      nextBillingDate.setDate(nextBillingDate.getDate() + 7);
    } else if (price.billingPeriod === 'QUARTERLY') {
      nextBillingDate.setMonth(nextBillingDate.getMonth() + 3);
    } else {
      nextBillingDate.setMonth(nextBillingDate.getMonth() + 1);
    }

    const sub = await prisma.customerSubscription.create({
      data: {
        organizationId: auth.organizationId,
        contactId: data.contactId,
        productId: data.productId,
        priceId: data.priceId,
        provider: data.provider,
        status: 'ACTIVE',
        startDate,
        nextBillingDate,
        amount: finalAmount,
        currency: price.currency,
        couponCode: data.couponCode || null,
      },
      include: {
        contact: true,
        product: true,
        price: true,
      },
    });

    return NextResponse.json({ success: true, data: sub }, { status: 201 });
  });
}
