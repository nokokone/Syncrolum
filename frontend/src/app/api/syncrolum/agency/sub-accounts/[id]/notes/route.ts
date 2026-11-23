export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { prisma } from '@/lib/server/prisma';
import { createSubAccountNote } from '@/lib/server/agency/service';

const CreateNoteSchema = z.object({
  content: z.string().trim().min(1),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  const notes = await prisma.subAccountNote.findMany({
    where: { agencyId: auth.agencyId, organizationId: id },
    orderBy: { createdAt: 'desc' },
    include: { author: { select: { name: true, email: true } } },
  });

  return NextResponse.json({ notes });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = CreateNoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'INVALID_DATA' }, { status: 400 });
    }

    const note = await createSubAccountNote(auth.agencyId, id, auth.userId, parsed.data.content);
    return NextResponse.json({ success: true, note }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'CREATE_NOTE_ERROR' }, { status: 400 });
  }
}
