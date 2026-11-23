export const runtime = 'nodejs';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

const folderSchema = z.object({
  name: z.string().min(1).max(80),
});

export async function GET(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const folders = await prisma.marketingSnippetFolder.findMany({
    where: { organizationId: gate.organizationId },
    include: { _count: { select: { snippets: true } } },
    orderBy: { name: 'asc' },
  });

  return NextResponse.json({ items: folders });
}

export async function POST(req: NextRequest) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;

  const body = await req.json().catch(() => null);
  const parsed = folderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const created = await prisma.marketingSnippetFolder.create({
    data: {
      organizationId: gate.organizationId,
      name: parsed.data.name,
    },
  });

  return NextResponse.json({ item: created }, { status: 201 });
}
