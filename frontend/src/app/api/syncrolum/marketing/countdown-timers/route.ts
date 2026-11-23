export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import type { Prisma } from '@prisma/client';

const timerSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(['FIXED', 'RECURRING', 'DYNAMIC']).default('FIXED'),
  endAt: z.string().datetime().optional().nullable(),
  durationMin: z.number().int().positive().optional().nullable(),
  timezone: z.string().default('Africa/Abidjan'),
  expiredAction: z.enum(['HIDE', 'REDIRECT', 'MESSAGE']).default('HIDE'),
  expiredValue: z.string().optional().nullable(),
  styleJson: z.record(z.string(), z.unknown()).optional().default({}),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const items = await prisma.marketingCountdownTimer.findMany({
    where: { organizationId: gate.organizationId },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = timerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const created = await prisma.marketingCountdownTimer.create({
    data: {
      organizationId: gate.organizationId,
      name: parsed.data.name,
      type: parsed.data.type,
      endAt: parsed.data.endAt ? new Date(parsed.data.endAt) : null,
      durationMin: parsed.data.durationMin ?? null,
      timezone: parsed.data.timezone,
      expiredAction: parsed.data.expiredAction,
      expiredValue: parsed.data.expiredValue ?? null,
      styleJson: parsed.data.styleJson as Prisma.InputJsonValue,
    },
  });

  return NextResponse.json({ item: created }, { status: 201 });
}
