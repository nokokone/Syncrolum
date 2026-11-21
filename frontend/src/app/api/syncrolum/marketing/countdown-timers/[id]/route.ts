export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import type { Prisma } from '@prisma/client';

const updateTimerSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  type: z.enum(['FIXED', 'RECURRING', 'DYNAMIC']).optional(),
  endAt: z.string().datetime().optional().nullable(),
  durationMin: z.number().int().positive().optional().nullable(),
  timezone: z.string().optional(),
  expiredAction: z.enum(['HIDE', 'REDIRECT', 'MESSAGE']).optional(),
  expiredValue: z.string().optional().nullable(),
  styleJson: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const item = await prisma.marketingCountdownTimer.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!item) {
    return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  }

  return NextResponse.json({ item });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const existing = await prisma.marketingCountdownTimer.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!existing) {
    return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateTimerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const updated = await prisma.marketingCountdownTimer.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.type !== undefined ? { type: parsed.data.type } : {}),
      ...(parsed.data.endAt !== undefined
        ? { endAt: parsed.data.endAt ? new Date(parsed.data.endAt) : null }
        : {}),
      ...(parsed.data.durationMin !== undefined ? { durationMin: parsed.data.durationMin } : {}),
      ...(parsed.data.timezone !== undefined ? { timezone: parsed.data.timezone } : {}),
      ...(parsed.data.expiredAction !== undefined
        ? { expiredAction: parsed.data.expiredAction }
        : {}),
      ...(parsed.data.expiredValue !== undefined ? { expiredValue: parsed.data.expiredValue } : {}),
      ...(parsed.data.styleJson !== undefined
        ? { styleJson: parsed.data.styleJson as Prisma.InputJsonValue }
        : {}),
    },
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

  const existing = await prisma.marketingCountdownTimer.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!existing) {
    return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  }

  await prisma.marketingCountdownTimer.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
