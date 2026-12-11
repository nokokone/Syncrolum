export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireAgencyAccess } from '@/lib/server/agency/auth';
import { prisma } from '@/lib/server/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  const snapshot = await prisma.accountSnapshot.findFirst({
    where: {
      id,
      OR: [{ agencyId: auth.agencyId }, { category: 'TEMPLATE' }],
    },
    include: {
      sourceOrganization: { select: { name: true } },
    },
  });

  if (!snapshot) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  return NextResponse.json({ snapshot });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  try {
    const body = (await req.json()) as { name?: unknown; industry?: unknown };
    const data: { name?: string; industry?: string } = {};
    if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim();
    if (typeof body.industry === 'string') data.industry = body.industry;
    // Isolation : on ne modifie que les snapshots de sa propre agence.
    const result = await prisma.accountSnapshot.updateMany({
      where: { id, agencyId: auth.agencyId },
      data,
    });
    if (result.count === 0) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    const updated = await prisma.accountSnapshot.findFirst({
      where: { id, agencyId: auth.agencyId },
    });
    return NextResponse.json({ success: true, snapshot: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAgencyAccess(req, { needCsrf: true });
  if (auth instanceof NextResponse) return auth;
  const { id } = await params;

  try {
    // Isolation : on ne supprime que les snapshots de sa propre agence.
    const result = await prisma.accountSnapshot.deleteMany({
      where: { id, agencyId: auth.agencyId },
    });
    if (result.count === 0) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
