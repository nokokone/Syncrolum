export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const snippetSchema = z.object({
  name: z.string().min(1).max(100),
  body: z.string().min(1),
  channel: z.enum(['EMAIL', 'SMS', 'WHATSAPP', 'ALL']).default('ALL'),
  folderId: z.string().optional().nullable(),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const { searchParams } = new URL(req.url);
  const folderId = searchParams.get('folderId');
  const channel = searchParams.get('channel');

  const items = await prisma.marketingSnippet.findMany({
    where: {
      organizationId: gate.organizationId,
      ...(folderId ? { folderId } : {}),
      ...(channel && channel !== 'ALL' ? { channel: { in: [channel, 'ALL'] } } : {}),
    },
    include: { folder: { select: { id: true, name: true } } },
    orderBy: { updatedAt: 'desc' },
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = snippetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const created = await prisma.marketingSnippet.create({
    data: {
      organizationId: gate.organizationId,
      name: parsed.data.name,
      body: parsed.data.body,
      channel: parsed.data.channel,
      folderId: parsed.data.folderId ?? null,
    },
    include: { folder: { select: { id: true, name: true } } },
  });

  return NextResponse.json({ item: created }, { status: 201 });
}
