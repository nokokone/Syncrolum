// GET  /api/syncrolum/affiliates/commissions - list commissions for current org
// POST /api/syncrolum/affiliates/commissions - record a commission manually
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const CreateBody = z.object({
  affiliateId: z.string().min(1),
  description: z.string().trim().min(1).max(400),
  amountCents: z.number().int().min(0),
  currency: z.string().length(3).optional(),
  reference: z.string().trim().max(120).optional(),
  status: z.enum(['PENDING', 'APPROVED']).optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const items = await prisma.affiliateCommission.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        affiliate: { select: { id: true, name: true, slug: true } },
      },
    });
    return NextResponse.json({ items });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const json = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const d = parsed.data;
    const affiliate = await prisma.affiliate.findFirst({
      where: { id: d.affiliateId, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!affiliate) return jsonError('AFFILIATE_NOT_FOUND', 404);
    const status = d.status ?? 'PENDING';
    const commission = await prisma.$transaction(async (tx) => {
      const c = await tx.affiliateCommission.create({
        data: {
          organizationId: auth.organizationId,
          affiliateId: affiliate.id,
          description: d.description,
          amountCents: d.amountCents,
          currency: d.currency ?? 'USD',
          status,
          reference: d.reference ?? null,
          approvedAt: status === 'APPROVED' ? new Date() : null,
        },
      });
      await tx.affiliate.update({
        where: { id: affiliate.id },
        data: {
          totalConversions: { increment: 1 },
          totalEarnedCents: { increment: d.amountCents },
        },
      });
      return c;
    });
    return NextResponse.json({ ok: true, commission }, { status: 201 });
  });
}
