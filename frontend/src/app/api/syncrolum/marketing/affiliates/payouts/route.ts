export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const payoutSchema = z.object({
  affiliateId: z.string().min(1),
  amountXof: z.number().int().positive(),
  status: z.enum(['PENDING', 'PAID', 'CANCELLED']).default('PENDING'),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const { searchParams } = new URL(req.url);
  const affiliateId = searchParams.get('affiliateId');
  const status = searchParams.get('status');

  const items = await prisma.marketingAffiliatePayout.findMany({
    where: {
      organizationId: gate.organizationId,
      ...(affiliateId ? { affiliateId } : {}),
      ...(status ? { status } : {}),
    },
    include: {
      affiliate: { select: { id: true, name: true, email: true, referralCode: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = payoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const affiliate = await prisma.marketingAffiliate.findFirst({
    where: { id: parsed.data.affiliateId, organizationId: gate.organizationId },
  });
  if (!affiliate) {
    return NextResponse.json({ error: 'AFFILIATE_NOT_FOUND' }, { status: 404 });
  }

  const created = await prisma.marketingAffiliatePayout.create({
    data: {
      organizationId: gate.organizationId,
      affiliateId: parsed.data.affiliateId,
      amountXof: parsed.data.amountXof,
      status: parsed.data.status,
      paidAt: parsed.data.status === 'PAID' ? new Date() : null,
    },
    include: { affiliate: true },
  });

  return NextResponse.json({ item: created }, { status: 201 });
}
