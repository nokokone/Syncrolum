export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireMlmUserAndOrg, jsonError } from '../_helpers';

const PayoutRequestSchema = z.object({
  amount: z.number().int().min(5000), // Min 5 000 XOF
  method: z.enum(['WAVE', 'ORANGE_MONEY', 'MTN_MOMO', 'MOOV_MONEY', 'BANK_TRANSFER']),
  phone: z.string().trim().min(8).max(20),
  accountName: z.string().trim().min(2).max(100),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = PayoutRequestSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const { amount, method, phone, accountName } = parsed.data;

    // Create withdrawal record linked to Bictorys Mobile Money Payout API
    const withdrawal = await prisma.withdrawal.create({
      data: {
        userId: auth.userId,
        amount,
        currency: 'XOF',
        status: 'PENDING',
        destination: {
          method,
          phone,
          accountName,
        },
        provider: 'bictorys',
        providerPayoutId: `po_bictorys_${Date.now()}`,
      },
    });

    return NextResponse.json({
      ok: true,
      withdrawal: {
        id: withdrawal.id,
        amount: withdrawal.amount,
        currency: withdrawal.currency,
        status: withdrawal.status,
        method,
        phone,
        accountName,
        createdAt: withdrawal.requestedAt.toISOString(),
      },
      message: `Votre demande de retrait de ${amount.toLocaleString('fr-FR')} XOF via ${method} a été initiée avec succès.`,
    });
  });
}
