// POST /api/syncrolum/sites/pages/[pageId]/clone — duplicate page
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import type { Prisma } from '@prisma/client';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ pageId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { pageId } = await params;

    const source = await prisma.sitePage.findFirst({
      where: {
        id: pageId,
        OR: [
          { organizationId: auth.organizationId },
          { project: { organizationId: auth.organizationId } },
        ],
      },
      include: { pageProducts: true },
    });
    if (!source) return jsonError('NOT_FOUND', 404);

    const highest = await prisma.sitePage.findFirst({
      where: { projectId: source.projectId },
      orderBy: { order: 'desc' },
      select: { order: true },
    });
    const nextOrder = (highest?.order ?? 0) + 1;

    const cloneSlug = `${source.path ? source.path.replace(/^\//, '') : 'page'}-copie-${Date.now().toString(36).slice(-4)}`;

    const cloned = await prisma.sitePage.create({
      data: {
        organizationId: auth.organizationId,
        projectId: source.projectId,
        siteId: source.siteId,
        name: `${source.name} (Copie)`,
        path: `/${cloneSlug}`,
        slug: cloneSlug,
        order: nextOrder,
        isPublished: false,
        contentJson: (source.contentJson ?? {}) as Prisma.InputJsonValue,
        variationContentJson: (source.variationContentJson ?? {}) as Prisma.InputJsonValue,
        seoMetaJson: (source.seoMetaJson ?? {}) as Prisma.InputJsonValue,
        isSplitTestEnabled: source.isSplitTestEnabled,
        controlTrafficPct: source.controlTrafficPct,
        pageProducts: {
          create: source.pageProducts.map((p) => ({
            productId: p.productId,
            priceId: p.priceId,
            displayPriceOverride: p.displayPriceOverride,
          })),
        },
      },
    });

    return NextResponse.json({ ok: true, page: cloned }, { status: 201 });
  });
}
