export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const updateCampaignSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  gateway: z.enum(['BICTORYS', 'STRIPE']).optional(),
  commissionType: z.enum(['PERCENT', 'FIXED_XOF']).optional(),
  commissionValue: z.number().int().positive().optional(),
  cookieDays: z.number().int().positive().optional(),
  payoutDelayDays: z.number().int().nonnegative().optional(),
  status: z.enum(['ACTIVE', 'PAUSED']).optional(),
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const item = await prisma.marketingAffiliateCampaign.findFirst({
    where: { id, organizationId: gate.organizationId },
    include: { affiliates: true },
  });
  if (!item) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  return NextResponse.json({ item });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const existing = await prisma.marketingAffiliateCampaign.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!existing) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = updateCampaignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const updated = await prisma.marketingAffiliateCampaign.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.gateway !== undefined ? { gateway: parsed.data.gateway } : {}),
      ...(parsed.data.commissionType !== undefined
        ? { commissionType: parsed.data.commissionType }
        : {}),
      ...(parsed.data.commissionValue !== undefined
        ? { commissionValue: parsed.data.commissionValue }
        : {}),
      ...(parsed.data.cookieDays !== undefined ? { cookieDays: parsed.data.cookieDays } : {}),
      ...(parsed.data.payoutDelayDays !== undefined
        ? { payoutDelayDays: parsed.data.payoutDelayDays }
        : {}),
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
    },
  });

  return NextResponse.json({ item: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const existing = await prisma.marketingAffiliateCampaign.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!existing) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  await prisma.marketingAffiliateCampaign.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
