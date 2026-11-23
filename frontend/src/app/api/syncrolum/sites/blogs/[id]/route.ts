// GET    /api/syncrolum/sites/blogs/[id] — get single blog
// PATCH  /api/syncrolum/sites/blogs/[id] — update blog
// DELETE /api/syncrolum/sites/blogs/[id] — delete blog
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import type { Prisma } from '@prisma/client';
import { requireUserAndOrg, jsonError, pickDefined } from '../../../_helpers';

const PatchBody = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  slug: z.string().trim().min(1).max(60).optional(),
  description: z.string().trim().max(100).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED']).optional(),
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

    const blog = await prisma.blogSite.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        posts: { orderBy: { createdAt: 'desc' } },
        _count: { select: { posts: true } },
      },
    });

    if (!blog) return jsonError('NOT_FOUND', 404);

    return NextResponse.json({ blog });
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

    const existing = await prisma.blogSite.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    const data: Prisma.BlogSiteUpdateInput = pickDefined({
      title: parsed.data.name,
      slug: parsed.data.slug,
      metaDescription: parsed.data.description,
      status: parsed.data.status,
    });

    const updated = await prisma.blogSite.update({
      where: { id },
      data,
    });

    return NextResponse.json({ ok: true, blog: updated });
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

    const existing = await prisma.blogSite.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    await prisma.blogSite.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
