// GET    /api/syncrolum/sites/domains/[id]
// PATCH  /api/syncrolum/sites/domains/[id] — verify / update
// DELETE /api/syncrolum/sites/domains/[id] — remove domain
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const domain = await prisma.siteDomain.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!domain) return jsonError('NOT_FOUND', 404);

    return NextResponse.json({ domain });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const existing = await prisma.siteDomain.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    // Simulate DNS check & mark verified
    const updated = await prisma.siteDomain.update({
      where: { id },
      data: { status: 'VERIFIED' },
    });

    return NextResponse.json({ ok: true, domain: updated });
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

    const existing = await prisma.siteDomain.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    await prisma.siteDomain.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
