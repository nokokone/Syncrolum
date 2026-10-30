// GET    /api/syncrolum/sites/[id] — site detail + nested pages
// PATCH  /api/syncrolum/sites/[id] — rename, re-describe, publish/unpublish
// DELETE /api/syncrolum/sites/[id] — cascade removes all pages
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError, pickDefined } from '../../_helpers';

const PatchBody = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(400).nullable().optional(),
  isPublished: z.boolean().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;
    const site = await prisma.site.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        pages: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            slug: true,
            title: true,
            isPublished: true,
            publishedAt: true,
            updatedAt: true,
          },
        },
      },
    });
    if (!site) return jsonError('NOT_FOUND', 404);
    return NextResponse.json({ site });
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
    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const row = await prisma.site.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true, isPublished: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);

    const data = pickDefined(parsed.data);
    // Stamp publishedAt the first time a site flips to published.
    const extra: { publishedAt?: Date } = {};
    if (data.isPublished === true && !row.isPublished) extra.publishedAt = new Date();

    const updated = await prisma.site.update({
      where: { id },
      data: { ...data, ...extra },
    });
    return NextResponse.json({ ok: true, site: updated });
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
    const row = await prisma.site.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!row) return jsonError('NOT_FOUND', 404);
    await prisma.site.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
