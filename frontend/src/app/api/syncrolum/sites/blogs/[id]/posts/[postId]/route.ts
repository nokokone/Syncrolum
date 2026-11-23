// GET    /api/syncrolum/sites/blogs/[id]/posts/[postId] — get single post
// PATCH  /api/syncrolum/sites/blogs/[id]/posts/[postId] — update post
// DELETE /api/syncrolum/sites/blogs/[id]/posts/[postId] — delete post
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import type { Prisma } from '@prisma/client';
import { requireUserAndOrg, jsonError, pickDefined } from '../../../../../_helpers';

const PatchBody = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  slug: z.string().trim().min(1).max(80).optional(),
  excerpt: z.string().trim().max(300).optional(),
  contentHtml: z.string().optional(),
  coverImageUrl: z.string().trim().optional(),
  authorName: z.string().trim().max(100).optional(),
  category: z.string().trim().max(80).optional(),
  tags: z.array(z.string().trim()).optional(),
  isPublished: z.boolean().optional(),
});

function countWords(str: string): number {
  const clean = str.replace(/<[^>]*>/g, ' ').trim();
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; postId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id, postId } = await params;

    const post = await prisma.blogPost.findFirst({
      where: { id: postId, blogSiteId: id, organizationId: auth.organizationId },
    });
    if (!post) return jsonError('NOT_FOUND', 404);

    return NextResponse.json({ post });
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; postId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id, postId } = await params;

    const json = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const existing = await prisma.blogPost.findFirst({
      where: { id: postId, blogSiteId: id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    const dataToUpdate: Prisma.BlogPostUpdateInput = {};
    if (parsed.data.title !== undefined) dataToUpdate.title = parsed.data.title;
    if (parsed.data.slug !== undefined) dataToUpdate.slug = parsed.data.slug;
    if (parsed.data.contentHtml !== undefined) {
      dataToUpdate.contentHtml = parsed.data.contentHtml;
      dataToUpdate.wordCount = countWords(parsed.data.contentHtml);
    }
    if (parsed.data.authorName !== undefined) dataToUpdate.authorName = parsed.data.authorName;
    if (parsed.data.category !== undefined) dataToUpdate.categories = [parsed.data.category];
    if (parsed.data.isPublished !== undefined) {
      dataToUpdate.status = parsed.data.isPublished ? 'PUBLISHED' : 'DRAFT';
      if (parsed.data.isPublished && existing.status !== 'PUBLISHED') {
        dataToUpdate.publishedAt = new Date();
      }
    }

    const updated = await prisma.blogPost.update({
      where: { id: postId },
      data: dataToUpdate,
    });

    return NextResponse.json({ ok: true, post: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; postId: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id, postId } = await params;

    const existing = await prisma.blogPost.findFirst({
      where: { id: postId, blogSiteId: id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('NOT_FOUND', 404);

    await prisma.blogPost.delete({ where: { id: postId } });
    return NextResponse.json({ ok: true });
  });
}
