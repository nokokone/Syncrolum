// GET    /api/syncrolum/sites/[id]/pages/[pageId] — full page incl. blocks
// PATCH  /api/syncrolum/sites/[id]/pages/[pageId] — update title/seo/blocks/publish
// DELETE /api/syncrolum/sites/[id]/pages/[pageId]
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError, pickDefined } from '../../../../_helpers';
import { BlocksArraySchema } from '@/lib/syncrolum/site-blocks';

const PatchBody = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(48)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  seoTitle: z.string().max(200).nullable().optional(),
  seoDescription: z.string().max(400).nullable().optional(),
  blocksJson: BlocksArraySchema.optional(),
  isPublished: z.boolean().optional(),
});

async function assertOwnedPage(
  authOrgId: string,
  siteId: string,
  pageId: string,
): Promise<{ id: string; isPublished: boolean; siteId: string | null } | null> {
  // One query: page row with its site's organizationId joined inline.
  const page = await prisma.sitePage.findFirst({
    where: { id: pageId, siteId, site: { organizationId: authOrgId } },
    select: { id: true, isPublished: true, siteId: true },
  });
  return page;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; pageId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id, pageId } = await params;
    const page = await prisma.sitePage.findFirst({
      where: { id: pageId, siteId: id, site: { organizationId: auth.organizationId } },
      include: {
        site: { select: { id: true, slug: true, name: true, isPublished: true } },
      },
    });
    if (!page) return jsonError('NOT_FOUND', 404);
    return NextResponse.json({ page });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; pageId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id, pageId } = await params;
    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const owned = await assertOwnedPage(auth.organizationId, id, pageId);
    if (!owned) return jsonError('NOT_FOUND', 404);

    // Slug change: enforce intra-site uniqueness.
    if (parsed.data.slug) {
      const conflict = await prisma.sitePage.findFirst({
        where: { siteId: id, slug: parsed.data.slug, NOT: { id: pageId } },
        select: { id: true },
      });
      if (conflict) return jsonError('SLUG_TAKEN', 409);
    }

    const data: Prisma.SitePageUpdateInput = pickDefined({
      title: parsed.data.title,
      slug: parsed.data.slug,
      seoTitle: parsed.data.seoTitle,
      seoDescription: parsed.data.seoDescription,
      isPublished: parsed.data.isPublished,
      blocksJson: parsed.data.blocksJson as Prisma.InputJsonValue | undefined,
    });

    if (parsed.data.isPublished === true && !owned.isPublished) {
      data.publishedAt = new Date();
    }

    const updated = await prisma.sitePage.update({ where: { id: pageId }, data });
    return NextResponse.json({ ok: true, page: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; pageId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id, pageId } = await params;
    const owned = await assertOwnedPage(auth.organizationId, id, pageId);
    if (!owned) return jsonError('NOT_FOUND', 404);
    await prisma.sitePage.delete({ where: { id: pageId } });
    return NextResponse.json({ ok: true });
  });
}
