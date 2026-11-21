export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const updatePayoutSchema = z.object({
  status: z.enum(['PENDING', 'PAID', 'CANCELLED']),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const existing = await prisma.marketingAffiliatePayout.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!existing) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = updatePayoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const updated = await prisma.marketingAffiliatePayout.update({
    where: { id },
    data: {
      status: parsed.data.status,
      paidAt: parsed.data.status === 'PAID' ? new Date() : null,
    },
    include: { affiliate: true },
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

  const existing = await prisma.marketingAffiliatePayout.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!existing) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  await prisma.marketingAffiliatePayout.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
