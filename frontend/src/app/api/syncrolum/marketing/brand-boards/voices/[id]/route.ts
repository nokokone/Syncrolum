export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const updateVoiceSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  toneOfVoice: z.string().min(1).max(100).optional(),
  targetAudience: z.string().optional().nullable(),
  painPoints: z.string().optional().nullable(),
  brandPromise: z.string().optional().nullable(),
  brandValues: z.string().optional().nullable(),
  whatBrandDoes: z.string().optional().nullable(),
  differentiator: z.string().optional().nullable(),
  isDefault: z.boolean().optional(),
  action: z.enum(['CLONE']).optional(),
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const item = await prisma.marketingBrandVoice.findFirst({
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

  const existing = await prisma.marketingBrandVoice.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!existing) {
    return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateVoiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  // Support Action CLONE
  if (parsed.data.action === 'CLONE') {
    const cloned = await prisma.marketingBrandVoice.create({
      data: {
        organizationId: gate.organizationId,
        title: `${existing.title} (Copie)`,
        toneOfVoice: existing.toneOfVoice,
        targetAudience: existing.targetAudience,
        painPoints: existing.painPoints,
        brandPromise: existing.brandPromise,
        brandValues: existing.brandValues,
        whatBrandDoes: existing.whatBrandDoes,
        differentiator: existing.differentiator,
        isDefault: false,
      },
    });
    return NextResponse.json({ item: cloned }, { status: 201 });
  }

  if (parsed.data.isDefault) {
    await prisma.marketingBrandVoice.updateMany({
      where: { organizationId: gate.organizationId, isDefault: true, NOT: { id } },
      data: { isDefault: false },
    });
  }

  const updated = await prisma.marketingBrandVoice.update({
    where: { id },
    data: {
      ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      ...(parsed.data.toneOfVoice !== undefined ? { toneOfVoice: parsed.data.toneOfVoice } : {}),
      ...(parsed.data.targetAudience !== undefined
        ? { targetAudience: parsed.data.targetAudience }
        : {}),
      ...(parsed.data.painPoints !== undefined ? { painPoints: parsed.data.painPoints } : {}),
      ...(parsed.data.brandPromise !== undefined ? { brandPromise: parsed.data.brandPromise } : {}),
      ...(parsed.data.brandValues !== undefined ? { brandValues: parsed.data.brandValues } : {}),
      ...(parsed.data.whatBrandDoes !== undefined
        ? { whatBrandDoes: parsed.data.whatBrandDoes }
        : {}),
      ...(parsed.data.differentiator !== undefined
        ? { differentiator: parsed.data.differentiator }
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

  const existing = await prisma.marketingBrandVoice.findFirst({
    where: { id, organizationId: gate.organizationId },
  });
  if (!existing) {
    return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  }

  await prisma.marketingBrandVoice.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
