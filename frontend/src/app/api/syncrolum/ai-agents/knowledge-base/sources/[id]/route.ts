export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg } from '@/app/api/syncrolum/_helpers';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireUserAndOrg(req, { needCsrf: false });
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const doc = await prisma.knowledgeDocument.findFirst({
    where: { id, organization_id: gate.organizationId },
    include: {
      folder: true,
      chunks: true,
    },
  });

  if (!doc) {
    return NextResponse.json({ error: 'SOURCE_NOT_FOUND' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, source: doc });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireUserAndOrg(req);
  if (gate instanceof NextResponse) return gate;
  const { id } = await params;

  const doc = await prisma.knowledgeDocument.findFirst({
    where: { id, organization_id: gate.organizationId },
  });

  if (!doc) {
    return NextResponse.json({ error: 'SOURCE_NOT_FOUND' }, { status: 404 });
  }

  // Suppression des chunks associés puis du document
  await prisma.documentChunk.deleteMany({ where: { document_id: id } });
  await prisma.knowledgeDocument.delete({ where: { id } });

  return NextResponse.json({ ok: true, message: 'Source supprimée' });
}
