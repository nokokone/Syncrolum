// POST /api/syncrolum/sites/projects/[id]/clone — Duplicate a project and all its pages
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const source = await prisma.siteProject.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        pages: {
          orderBy: { order: 'asc' },
          include: {
            pageProducts: true,
          },
        },
      },
    });

    if (!source) return jsonError('NOT_FOUND', 404);

    const baseName = `${source.name} (Copie)`;
    const baseSlug = `${source.slug}-copie`;

    let slug = baseSlug;
    for (let i = 0; i < 20; i++) {
      const existing = await prisma.siteProject.findFirst({
        where: { organizationId: auth.organizationId, slug },
        select: { id: true },
      });
      if (!existing) break;
      slug = `${baseSlug}-${i + 2}`;
    }

    const cloned = await prisma.$transaction(async (tx) => {
      const newProj = await tx.siteProject.create({
        data: {
          organizationId: auth.organizationId,
          name: baseName,
          kind: source.kind,
          slug,
          folderId: source.folderId,
          domainId: source.domainId,
          status: 'DRAFT',
          settingsJson: source.settingsJson ? (source.settingsJson as any) : undefined,
        },
      });

      for (const p of source.pages) {
        const newPage = await tx.sitePage.create({
          data: {
            projectId: newProj.id,
            name: p.name,
            path: p.path,
            slug: `${p.slug}-copie`,
            order: p.order,
            isPublished: p.isPublished,
            isSplitTestEnabled: p.isSplitTestEnabled,
            controlTrafficPct: p.controlTrafficPct,
            contentJson: p.contentJson ? (p.contentJson as any) : undefined,
            variationContentJson: p.variationContentJson
              ? (p.variationContentJson as any)
              : undefined,
            blocksJson: p.blocksJson ? (p.blocksJson as any) : undefined,
            seoMetaJson: p.seoMetaJson ? (p.seoMetaJson as any) : undefined,
          },
        });

        for (const pp of p.pageProducts) {
          await tx.sitePageProduct.create({
            data: {
              pageId: newPage.id,
              productId: pp.productId,
              priceId: pp.priceId,
              displayPriceOverride: pp.displayPriceOverride,
            },
          });
        }
      }

      return newProj;
    });

    const fullCloned = await prisma.siteProject.findUnique({
      where: { id: cloned.id },
      include: {
        pages: true,
        _count: { select: { pages: true } },
      },
    });

    return NextResponse.json({ ok: true, project: fullCloned }, { status: 201 });
  });
}
