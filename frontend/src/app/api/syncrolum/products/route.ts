// GET  /api/syncrolum/products?search=&limit=  — list products scoped to organization
// POST /api/syncrolum/products                 — create product
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';

const CreateBody = z.object({
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().max(2000).optional().nullable(),
  priceCents: z.number().int().min(0),
  currency: z.string().trim().toUpperCase().min(3).max(4).default('XOF'),
  isRecurring: z.boolean().default(false),
  stripePriceId: z.string().trim().max(100).optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const search = url.searchParams.get('search')?.trim() ?? '';
    const limit = Math.min(Math.max(Number(url.searchParams.get('limit') ?? 50), 1), 200);

    const where = {
      organizationId: auth.organizationId,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { description: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const items = await prisma.product.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });

    return NextResponse.json({ items, count: items.length });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError('INVALID_JSON', 400);
    }

    const parsed = CreateBody.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const { name, description, priceCents, currency, isRecurring, stripePriceId } = parsed.data;

    const product = await prisma.product.create({
      data: {
        organizationId: auth.organizationId,
        name,
        description: description ?? null,
        priceCents,
        currency,
        isRecurring,
        stripePriceId: stripePriceId ?? null,
      },
    });

    return NextResponse.json({ product }, { status: 201 });
  });
}

