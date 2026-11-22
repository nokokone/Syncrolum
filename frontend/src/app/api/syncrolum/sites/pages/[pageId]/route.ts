// GET    /api/syncrolum/sites/pages/[pageId] — get single page with products
// PATCH  /api/syncrolum/sites/pages/[pageId] — update content/SEO/split-test
// DELETE /api/syncrolum/sites/pages/[pageId] — delete page
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import type { Prisma } from '@prisma/client';
import { requireUserAndOrg, jsonError, pickDefined } from '../../../_helpers';

const PatchBody = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  path: z.string().trim().max(120).optional(),
  order: z.number().int().min(0).optional(),
  isPublished: z.boolean().optional(),
  contentJson: z.unknown().optional(),
  variationContentJson: z.unknown().optional(),
  seoMetaJson: z.unknown().optional(),
  isSplitTestEnabled: z.boolean().optional(),
  controlTrafficPct: z.number().int().min(0).max(100).optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ pageId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { pageId } = await params;

    const page = await prisma.sitePage.findFirst({
      where: {
        id: pageId,
        OR: [
          { organizationId: auth.organizationId },
          { project: { organizationId: auth.organizationId } },
          { site: { organizationId: auth.organizationId } },
        ],
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            kind: true,
            slug: true,
            domain: { select: { hostname: true } },
          },
        },
        pageProducts: {
          include: {
            product: { select: { id: true, title: true, productType: true, mediaUrls: true } },
            price: { select: { id: true, name: true, amount: true, currency: true } },
          },
        },
      },
    });

    if (!page) return jsonError('NOT_FOUND', 404);

    return NextResponse.json({ page });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ pageId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { pageId } = await params;

    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const existing = await prisma.sitePage.findFirst({
      where: {
        id: pageId,
        OR: [
          { organizationId: auth.organizationId },
          { project: { organizationId: auth.organizationId } },
          { site: { organizationId: auth.organizationId } },
        ],
      },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    const data: Prisma.SitePageUpdateInput = pickDefined({
      name: parsed.data.name,
      path: parsed.data.path,
      order: parsed.data.order,
      isPublished: parsed.data.isPublished,
      contentJson: parsed.data.contentJson as Prisma.InputJsonValue | undefined,
      variationContentJson: parsed.data.variationContentJson as Prisma.InputJsonValue | undefined,
      seoMetaJson: parsed.data.seoMetaJson as Prisma.InputJsonValue | undefined,
      isSplitTestEnabled: parsed.data.isSplitTestEnabled,
      controlTrafficPct: parsed.data.controlTrafficPct,
    });

    const updated = await prisma.sitePage.update({
      where: { id: pageId },
      data,
    });

    return NextResponse.json({ ok: true, page: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ pageId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { pageId } = await params;

    const existing = await prisma.sitePage.findFirst({
      where: {
        id: pageId,
        OR: [
          { organizationId: auth.organizationId },
          { project: { organizationId: auth.organizationId } },
          { site: { organizationId: auth.organizationId } },
        ],
      },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    await prisma.sitePage.delete({ where: { id: pageId } });
    return NextResponse.json({ ok: true });
  });
}
