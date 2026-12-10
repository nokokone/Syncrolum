export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireMlmUserAndOrg, jsonError } from '../../_helpers';
import { PACK_CATALOGUE } from '@/lib/server/packs/catalogue';

const SubscribeSchema = z.object({
  packId: z.string().trim().min(1),
  paymentMethod: z.enum(['WAVE', 'ORANGE_MONEY', 'MTN_MOMO', 'CARD']).optional(),
  customerEmail: z.string().trim().email().optional(),
  customerPhone: z.string().trim().min(6).max(30).optional(),
  customerName: z.string().trim().min(2).max(120).optional(),
});

export interface SubscribeResponse {
  ok: true;
  order: {
    id: string;
    packId: string;
    packName: string;
    amount: number;
    currency: string;
    status: string;
    provider: string;
    paymentMethod: string | null;
    expiresAt: string;
    createdAt: string;
  };
  message: string;
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = SubscribeSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const data = parsed.data;

    const pack = PACK_CATALOGUE.find((p) => p.id === data.packId);
    if (!pack) return jsonError('PACK_NOT_FOUND', 404);
    if (pack.status !== 'active') return jsonError('PACK_INACTIVE', 409);

    // Idempotency-Key header optional; if not provided, use a request-scoped key.
    // Keeps POST retries safe (@unique on Order.idempotencyKey).
    const idempotencyKey =
      req.headers.get('idempotency-key')?.trim() ||
      `mlm-pack-${auth.userId}-${data.packId}-${Date.now()}`;

    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24h PENDING window

    // Replay-safe create — if the idempotencyKey already exists, return it.
    const existing = await prisma.order.findUnique({
      where: { idempotencyKey },
      select: { id: true },
    });
    const order = existing
      ? await prisma.order.findUniqueOrThrow({
          where: { id: existing.id },
        })
      : await prisma.order.create({
          data: {
            userId: auth.userId,
            organizationId: auth.organizationId,
            amount: pack.priceFcfa,
            currency: 'XOF',
            status: 'PENDING',
            provider: 'mlm-checkout',
            idempotencyKey,
            expiresAt,
            customerEmail: data.customerEmail ?? null,
            customerPhone: data.customerPhone ?? null,
            customerName: data.customerName ?? null,
            paymentMethod: data.paymentMethod ?? null,
            metadata: {
              kind: 'mlm-pack-subscription',
              packId: pack.id,
              packName: pack.name,
              packTier: pack.tier,
              commissionPct: pack.commissionPct,
            },
          },
        });

    const response: SubscribeResponse = {
      ok: true,
      order: {
        id: order.id,
        packId: pack.id,
        packName: pack.name,
        amount: order.amount,
        currency: order.currency,
        status: order.status,
        provider: order.provider,
        paymentMethod: order.paymentMethod,
        expiresAt: order.expiresAt.toISOString(),
        createdAt: order.createdAt.toISOString(),
      },
      message: `Souscription au ${pack.name} initiée · ${pack.priceFcfa.toLocaleString('fr-FR')} XOF`,
    };
    return NextResponse.json(response);
  });
}
