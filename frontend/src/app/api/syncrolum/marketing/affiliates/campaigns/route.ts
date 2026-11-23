export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const campaignSchema = z.object({
  name: z.string().min(1).max(100),
  gateway: z.enum(['BICTORYS', 'STRIPE']).default('BICTORYS'),
  commissionType: z.enum(['PERCENT', 'FIXED_XOF']).default('PERCENT'),
  commissionValue: z.number().int().positive().default(20),
  cookieDays: z.number().int().positive().default(30),
  payoutDelayDays: z.number().int().nonnegative().default(14),
  status: z.enum(['ACTIVE', 'PAUSED']).default('ACTIVE'),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const items = await prisma.marketingAffiliateCampaign.findMany({
    where: { organizationId: gate.organizationId },
    include: { _count: { select: { affiliates: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = campaignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const created = await prisma.marketingAffiliateCampaign.create({
    data: {
      organizationId: gate.organizationId,
      name: parsed.data.name,
      gateway: parsed.data.gateway,
      commissionType: parsed.data.commissionType,
      commissionValue: parsed.data.commissionValue,
      cookieDays: parsed.data.cookieDays,
      payoutDelayDays: parsed.data.payoutDelayDays,
      status: parsed.data.status,
    },
  });

  return NextResponse.json({ item: created }, { status: 201 });
}
