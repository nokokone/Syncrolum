// GET    /api/syncrolum/snapshots/[id] - full snapshot (includes contentJson)
// DELETE /api/syncrolum/snapshots/[id]
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const snapshot = await prisma.snapshot.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!snapshot) return jsonError('NOT_FOUND', 404);
    return NextResponse.json({ snapshot });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const row = await prisma.snapshot.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    await prisma.snapshot.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
