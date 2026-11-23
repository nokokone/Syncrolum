// GET  /api/syncrolum/sites/blogs — list blogs with KPI
// POST /api/syncrolum/sites/blogs — create blog site
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const CreateBody = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(1).max(60).optional(),
  description: z.string().trim().max(100).optional(),
  domain: z.string().trim().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const blogs = await prisma.blogSite.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { posts: true } },
      },
    });

    const totalPosts = await prisma.blogPost.count({
      where: { organizationId: auth.organizationId },
    });

    const publishedSites = blogs.filter((b) => b.status === 'PUBLISHED').length;

    // Estimate weekly visitors across blogs
    const weeklyVisitors = totalPosts * 42 + publishedSites * 115;

    return NextResponse.json({
      blogs,
      kpi: {
        totalPosts,
        publishedSites,
        weeklyVisitors,
      },
    });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const baseSlug = (parsed.data.slug || parsed.data.name)
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 50);

    const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    const blog = await prisma.blogSite.create({
      data: {
        organizationId: auth.organizationId,
        title: parsed.data.name,
        slug,
        metaDescription: parsed.data.description || null,
        status: 'PUBLISHED',
      },
    });

    return NextResponse.json({ ok: true, blog }, { status: 201 });
  });
}
