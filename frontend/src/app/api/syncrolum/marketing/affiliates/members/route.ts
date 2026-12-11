export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const memberSchema = z.object({
  campaignId: z.string().min(1),
  name: z.string().min(1).max(100),
  email: z.string().email(),
  referralCode: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_-]+$/)
    .optional(),
  contactId: z.string().optional().nullable(),
  status: z.enum(['ACTIVE', 'PENDING', 'SUSPENDED']).default('ACTIVE'),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const { searchParams } = new URL(req.url);
  const campaignId = searchParams.get('campaignId');

  const items = await prisma.marketingAffiliate.findMany({
    where: {
      organizationId: gate.organizationId,
      ...(campaignId ? { campaignId } : {}),
    },
    include: {
      campaign: {
        select: {
          id: true,
          name: true,
          commissionType: true,
          commissionValue: true,
          gateway: true,
        },
      },
      _count: { select: { payouts: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = memberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  // VÃ©rifier la campagne
  const campaign = await prisma.marketingAffiliateCampaign.findFirst({
    where: { id: parsed.data.campaignId, organizationId: gate.organizationId },
  });
  if (!campaign) {
    return NextResponse.json({ error: 'CAMPAIGN_NOT_FOUND' }, { status: 404 });
  }

  // GÃ©nÃ©rer referralCode si non fourni
  const baseCode = (
    parsed.data.referralCode ||
    parsed.data.name.slice(0, 4) + Math.floor(1000 + Math.random() * 9000)
  )
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');

  const created = await prisma.marketingAffiliate.create({
    data: {
      organizationId: gate.organizationId,
      campaignId: parsed.data.campaignId,
      name: parsed.data.name,
      email: parsed.data.email,
      referralCode: baseCode,
      contactId: parsed.data.contactId ?? null,
      status: parsed.data.status,
    },
    include: { campaign: true },
  });

  return NextResponse.json({ item: created }, { status: 201 });
}
