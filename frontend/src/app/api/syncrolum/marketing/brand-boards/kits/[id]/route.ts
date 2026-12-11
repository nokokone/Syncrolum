export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';
import type { Prisma } from '@prisma/client';

const updateKitSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  presetStyle: z
    .enum(['BLANK', 'EARTH', 'LAGOON', 'ELEMENTS', 'TENDER', 'DESERT', 'DUSK', 'COFFEE'])
    .optional(),
  logosJson: z.record(z.string(), z.unknown()).optional(),
  colorsJson: z
    .array(z.object({ name: z.string(), hex: z.string() }))
    .max(10)
    .optional(),
  typographyJson: z.record(z.string(), z.unknown()).optional(),
  isDefault: z.boolean().optional(),
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const item = await prisma.marketingBrandKit.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!item) {
    return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  }

  return NextResponse.json({ item });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const existing = await prisma.marketingBrandKit.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!existing) {
    return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateKitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  if (parsed.data.isDefault) {
    await prisma.marketingBrandKit.updateMany({
      where: { organizationId: gate.organizationId, isDefault: true, NOT: { id } },
      data: { isDefault: false },
    });
  }

  const updated = await prisma.marketingBrandKit.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.presetStyle !== undefined ? { presetStyle: parsed.data.presetStyle } : {}),
      ...(parsed.data.logosJson !== undefined
        ? { logosJson: parsed.data.logosJson as Prisma.InputJsonValue }
        : {}),
      ...(parsed.data.colorsJson !== undefined
        ? { colorsJson: parsed.data.colorsJson as Prisma.InputJsonValue }
        : {}),
      ...(parsed.data.typographyJson !== undefined
        ? { typographyJson: parsed.data.typographyJson as Prisma.InputJsonValue }
        : {}),
      ...(parsed.data.isDefault !== undefined ? { isDefault: parsed.data.isDefault } : {}),
    },
  });

  return NextResponse.json({ item: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const existing = await prisma.marketingBrandKit.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!existing) {
    return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  }

  await prisma.marketingBrandKit.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
