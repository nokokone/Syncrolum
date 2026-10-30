// GET  /api/syncrolum/sites/[id]/pages — list pages for a site
// POST /api/syncrolum/sites/[id]/pages — create a new empty page
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import { blockTemplate } from '@/lib/syncrolum/site-blocks';

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

const CreateBody = z.object({
  title: z.string().trim().min(1).max(120),
  slug: z
    .string()
    .trim()
    .max(48)
    .regex(/^[a-z0-9-]*$/)
    .optional(),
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
      select: { id: true },
    });
    if (!site) return jsonError('NOT_FOUND', 404);
    const items = await prisma.sitePage.findMany({
      where: { siteId: site.id },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        slug: true,
        title: true,
        isPublished: true,
        publishedAt: true,
        updatedAt: true,
      },
    });
    return NextResponse.json({ items });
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
    const json = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const d = parsed.data;

    const site = await prisma.site.findFirst({
      where: { id, organizationId: auth.organizationId },
      select: { id: true },
    });
    if (!site) return jsonError('NOT_FOUND', 404);

    // Page slugs are unique within a site. Retry with numeric suffix.
    const base = (d.slug && d.slug.length > 0 ? d.slug : slugify(d.title)) || 'page';
    let slug = base;
    for (let i = 0; i < 20; i++) {
      const existing = await prisma.sitePage.findFirst({
        where: { siteId: site.id, slug },
        select: { id: true },
      });
      if (!existing) break;
      slug = `${base}-${i + 2}`;
    }

    const page = await prisma.sitePage.create({
      data: {
        siteId: site.id,
        slug,
        title: d.title,
        blocksJson: [blockTemplate('hero'), blockTemplate('markdown')],
      },
    });
    return NextResponse.json({ ok: true, page }, { status: 201 });
  });
}
