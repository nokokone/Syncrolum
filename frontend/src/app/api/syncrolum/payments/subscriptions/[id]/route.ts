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

    const existing = await prisma.customerSubscription.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) {
      return jsonError('subscription_not_found', 404, 'Abonnement introuvable');
    }

    const body = await req.json().catch(() => ({}));
    const action = body.action || 'CANCEL';

    if (action === 'CANCEL') {
      const updated = await prisma.customerSubscription.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
        },
      });
      return NextResponse.json({
        success: true,
        data: updated,
        message: 'Abonnement résilié avec succès',
      });
    }

    if (action === 'RESUME') {
      const updated = await prisma.customerSubscription.update({
        where: { id },
        data: {
          status: 'ACTIVE',
          cancelledAt: null,
        },
      });
      return NextResponse.json({ success: true, data: updated, message: 'Abonnement réactivé' });
    }

    return jsonError('unsupported_action', 400, 'Action non reconnue');
  });
}
