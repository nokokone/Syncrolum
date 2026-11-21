export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const voiceSchema = z.object({
  title: z.string().min(1).max(120),
  toneOfVoice: z.string().min(1).max(100).default('Professionnel et inspirant'),
  targetAudience: z.string().optional().nullable(),
  painPoints: z.string().optional().nullable(),
  brandPromise: z.string().optional().nullable(),
  brandValues: z.string().optional().nullable(),
  whatBrandDoes: z.string().optional().nullable(),
  differentiator: z.string().optional().nullable(),
  isDefault: z.boolean().optional().default(false),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const items = await prisma.marketingBrandVoice.findMany({
    where: { organizationId: gate.organizationId },
    orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = voiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  if (parsed.data.isDefault) {
    await prisma.marketingBrandVoice.updateMany({
      where: { organizationId: gate.organizationId, isDefault: true },
      data: { isDefault: false },
    });
  }

  const created = await prisma.marketingBrandVoice.create({
    data: {
      organizationId: gate.organizationId,
      title: parsed.data.title,
      toneOfVoice: parsed.data.toneOfVoice,
      targetAudience: parsed.data.targetAudience ?? null,
      painPoints: parsed.data.painPoints ?? null,
      brandPromise: parsed.data.brandPromise ?? null,
      brandValues: parsed.data.brandValues ?? null,
      whatBrandDoes: parsed.data.whatBrandDoes ?? null,
      differentiator: parsed.data.differentiator ?? null,
      isDefault: parsed.data.isDefault,
    },
  });

  return NextResponse.json({ item: created }, { status: 201 });
}
