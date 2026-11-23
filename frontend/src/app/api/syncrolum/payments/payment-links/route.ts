export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const CreatePaymentLinkSchema = z.object({
  title: z.string().min(1, 'Le titre est requis'),
  slug: z.string().optional(),
  productId: z.string().optional().nullable(),
  priceId: z.string().optional().nullable(),
  amount: z.number().min(0).optional().nullable(),
  currency: z.string().length(3).default('XOF'),
  successUrl: z.string().url().optional().nullable(),
  cancelUrl: z.string().url().optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const links = await prisma.paymentLink.findMany({
      where: { organizationId: auth.organizationId },
      include: {
        product: { select: { id: true, title: true, productType: true } },
        price: { select: { id: true, name: true, amount: true, currency: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      data: links,
      total: links.length,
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

    const parsed = CreatePaymentLinkSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('validation_error', 422, 'Données de lien invalides');
    }

    const data = parsed.data;
    const baseSlug =
      data.slug ||
      data.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    const uniqueSlug = `${baseSlug}-${randomUUID().slice(0, 6)}`;

    const link = await prisma.paymentLink.create({
      data: {
        organizationId: auth.organizationId,
        title: data.title,
        slug: uniqueSlug,
        productId: data.productId || null,
        priceId: data.priceId || null,
        amount: data.amount ?? null,
        currency: data.currency,
        successUrl: data.successUrl || null,
        cancelUrl: data.cancelUrl || null,
      },
      include: {
        product: true,
        price: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: link,
        url: `/pay/${link.slug}`,
      },
      { status: 201 },
    );
  });
}
