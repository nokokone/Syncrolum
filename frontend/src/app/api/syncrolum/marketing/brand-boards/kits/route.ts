export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import type { Prisma } from '@prisma/client';

const kitSchema = z.object({
  name: z.string().min(1).max(100),
  presetStyle: z
    .enum(['BLANK', 'EARTH', 'LAGOON', 'ELEMENTS', 'TENDER', 'DESERT', 'DUSK', 'COFFEE'])
    .default('BLANK'),
  logosJson: z.record(z.string(), z.unknown()).optional().default({}),
  colorsJson: z
    .array(
      z.object({ name: z.string(), hex: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/) }),
    )
    .max(10)
    .optional()
    .default([]),
  typographyJson: z.record(z.string(), z.unknown()).optional().default({
    headingFont: 'Inter',
    bodyFont: 'Inter',
  }),
  isDefault: z.boolean().optional().default(false),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const items = await prisma.marketingBrandKit.findMany({
    where: { organizationId: gate.organizationId },
    orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = kitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  // Si dÃ©fini comme default, rÃ©voquer les autres
  if (parsed.data.isDefault) {
    await prisma.marketingBrandKit.updateMany({
      where: { organizationId: gate.organizationId, isDefault: true },
      data: { isDefault: false },
    });
  }

  const created = await prisma.marketingBrandKit.create({
    data: {
      organizationId: gate.organizationId,
      name: parsed.data.name,
      presetStyle: parsed.data.presetStyle,
      logosJson: parsed.data.logosJson as Prisma.InputJsonValue,
      colorsJson: parsed.data.colorsJson as Prisma.InputJsonValue,
      typographyJson: parsed.data.typographyJson as Prisma.InputJsonValue,
      isDefault: parsed.data.isDefault,
    },
  });

  return NextResponse.json({ item: created }, { status: 201 });
}
