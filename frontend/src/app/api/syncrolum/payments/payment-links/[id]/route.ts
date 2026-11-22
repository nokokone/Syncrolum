export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const existing = await prisma.paymentLink.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) {
      return jsonError('link_not_found', 404, 'Lien de paiement introuvable');
    }

    const body = await req.json().catch(() => ({}));
    const updated = await prisma.paymentLink.update({
      where: { id },
      data: {
        active: body.active !== undefined ? Boolean(body.active) : existing.active,
        title: body.title || existing.title,
      },
    });

    return NextResponse.json({ success: true, data: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    await prisma.paymentLink.deleteMany({
      where: { id, organizationId: auth.organizationId },
    });

    return NextResponse.json({ success: true, deletedId: id });
  });
}
