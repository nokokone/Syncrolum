// GET  /api/syncrolum/sites/blogs/[id]/posts — list posts of blog
// POST /api/syncrolum/sites/blogs/[id]/posts — create post
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../../_helpers';

const CreateBody = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().min(1).max(80).optional(),
  excerpt: z.string().trim().max(300).optional(),
  contentHtml: z.string().default(''),
  coverImageUrl: z.string().trim().optional(),
  authorName: z.string().trim().max(100).optional(),
  category: z.string().trim().max(80).optional(),
  tags: z.array(z.string().trim()).optional(),
  isPublished: z.boolean().default(false),
});

function countWords(str: string): number {
  const clean = str.replace(/<[^>]*>/g, ' ').trim();
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const posts = await prisma.blogPost.findMany({
      where: { blogSiteId: id, organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ posts });
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const { id } = await params;

    const blog = await prisma.blogSite.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!blog) return jsonError('NOT_FOUND', 404);

    const json = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const baseSlug = (parsed.data.slug || parsed.data.title)
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 70);

    const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
    const wordCount = countWords(parsed.data.contentHtml);

    const status = parsed.data.isPublished ? 'PUBLISHED' : 'DRAFT';

    const post = await prisma.blogPost.create({
      data: {
        organizationId: auth.organizationId,
        blogSiteId: id,
        title: parsed.data.title,
        slug,
        contentHtml: parsed.data.contentHtml,
        authorName: parsed.data.authorName || 'Équipe Syncrolum',
        categories: [parsed.data.category || 'Général'],
        wordCount,
        status,
        publishedAt: parsed.data.isPublished ? new Date() : null,
      },
    });

    return NextResponse.json({ ok: true, post }, { status: 201 });
  });
}
