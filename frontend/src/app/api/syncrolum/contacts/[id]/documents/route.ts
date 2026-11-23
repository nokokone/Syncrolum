// GET  /api/syncrolum/contacts/[id]/documents — list contact documents
// POST /api/syncrolum/contacts/[id]/documents — attach document to contact
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const CreateDocumentSchema = z.object({
  title: z.string().trim().min(1).max(200),
  direction: z.enum(['INTERNAL', 'SENT', 'RECEIVED']).default('INTERNAL'),
  fileUrl: z.string().url().max(1000),
  mimeType: z.string().max(100).optional().nullable(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id: contactId } = await params;

    const url = new URL(req.url);
    const direction = url.searchParams.get('direction')?.trim();

    const documents = await prisma.contactDocument.findMany({
      where: {
        contactId,
        organizationId: auth.organizationId,
        ...(direction ? { direction } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ documents });
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id: contactId } = await params;

    const contact = await prisma.contact.findFirst({
      where: { id: contactId, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!contact) return jsonError('NOT_FOUND', 404, 'Contact introuvable');

    const body = await req.json().catch(() => null);
    const parsed = CreateDocumentSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const doc = await prisma.contactDocument.create({
      data: {
        organizationId: auth.organizationId,
        contactId,
        title: parsed.data.title,
        direction: parsed.data.direction,
        fileUrl: parsed.data.fileUrl,
        mimeType: parsed.data.mimeType ?? null,
      },
    });

    return NextResponse.json({ ok: true, document: doc }, { status: 201 });
  });
}
