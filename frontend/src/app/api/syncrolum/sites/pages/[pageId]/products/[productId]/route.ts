// DELETE /api/syncrolum/sites/pages/[pageId]/products/[productId] — detach product
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../../_helpers';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ pageId: string; productId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { pageId, productId } = await params;

    const page = await prisma.sitePage.findFirst({
      where: {
        id: pageId,
        OR: [
          { organizationId: auth.organizationId },
          { project: { organizationId: auth.organizationId } },
          { site: { organizationId: auth.organizationId } },
        ],
      },
    });
    if (!page) return jsonError('NOT_FOUND', 404);

    await prisma.sitePageProduct.deleteMany({
      where: { pageId, productId },
    });

    return NextResponse.json({ ok: true });
  });
}
