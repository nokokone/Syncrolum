export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const updateMemberSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  status: z.enum(['ACTIVE', 'PENDING', 'SUSPENDED']).optional(),
  campaignId: z.string().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const item = await prisma.marketingAffiliate.findFirst({
    where: { id, organizationId: gate.organizationId },
    include: { campaign: true, payouts: { orderBy: { createdAt: 'desc' } } },
  });
  if (!item) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  return NextResponse.json({ item });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const existing = await prisma.marketingAffiliate.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!existing) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = updateMemberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const updated = await prisma.marketingAffiliate.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.email !== undefined ? { email: parsed.data.email } : {}),
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      ...(parsed.data.campaignId !== undefined ? { campaignId: parsed.data.campaignId } : {}),
    },
    include: { campaign: true },
  });

  return NextResponse.json({ item: updated });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const existing = await prisma.marketingAffiliate.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!existing) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  await prisma.marketingAffiliate.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
