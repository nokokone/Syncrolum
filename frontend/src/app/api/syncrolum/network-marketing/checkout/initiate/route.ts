export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireMlmUserAndOrg, jsonError } from '../../_helpers';

const METHOD_IDS = ['wave', 'orange', 'mtn', 'moov'] as const;
type MethodId = (typeof METHOD_IDS)[number];

const PAYMENT_METHOD_MAP: Record<MethodId, string> = {
  wave: 'WAVE',
  orange: 'ORANGE_MONEY',
  mtn: 'MTN_MOMO',
  moov: 'MOOV_MONEY',
};

const InitiateSchema = z.object({
  method: z.enum(METHOD_IDS as unknown as [MethodId, ...MethodId[]]),
  phone: z.string().trim().min(6).max(30),
  email: z.string().trim().email().optional(),
  customerName: z.string().trim().min(2).max(120).optional(),
  amountFcfa: z.number().int().min(500).max(10_000_000).optional(),
  packId: z.string().trim().max(60).optional(),
});

export interface InitiateCheckoutResponse {
  ok: true;
  order: {
    id: string;
    reference: string;
    amount: number;
    currency: string;
    method: MethodId;
    paymentMethod: string;
    status: 'PENDING';
    expiresAt: string;
    createdAt: string;
  };
  message: string;
}

function makeReference(): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `RZF-${rand}`;
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = InitiateSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const data = parsed.data;

    const amount = data.amountFcfa ?? 25_000; // Starter Terrain default
    const paymentMethod = PAYMENT_METHOD_MAP[data.method];
    const reference = makeReference();
    const idempotencyKey =
      req.headers.get('idempotency-key')?.trim() ||
      `mlm-checkout-${auth.userId}-${reference}-${Date.now()}`;
    const expiresAt = new Date(Date.now() + 1000 * 60 * 15); // 15 min push window

    const existing = await prisma.order.findUnique({
      where: { idempotencyKey },
      select: { id: true },
    });

    const order = existing
      ? await prisma.order.findUniqueOrThrow({ where: { id: existing.id } })
      : await prisma.order.create({
          data: {
            userId: auth.userId,
            organizationId: auth.organizationId,
            amount,
            currency: 'XOF',
            status: 'PENDING',
            provider: 'mlm-checkout',
            idempotencyKey,
            expiresAt,
            paymentMethod,
            customerEmail: data.email ?? null,
            customerPhone: data.phone,
            customerName: data.customerName ?? null,
            metadata: {
              kind: 'mlm-momo-checkout',
              method: data.method,
              reference,
              ...(data.packId ? { packId: data.packId } : {}),
            },
          },
        });

    const response: InitiateCheckoutResponse = {
      ok: true,
      order: {
        id: order.id,
        reference,
        amount: order.amount,
        currency: order.currency,
        method: data.method,
        paymentMethod,
        status: 'PENDING',
        expiresAt: order.expiresAt.toISOString(),
        createdAt: order.createdAt.toISOString(),
      },
      message: `Push ${data.method.toUpperCase()} envoyé sur ${data.phone}`,
    };
    return NextResponse.json(response);
  });
}
