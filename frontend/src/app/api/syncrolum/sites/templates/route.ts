// GET  /api/syncrolum/sites/templates — List all catalog templates
// POST /api/syncrolum/sites/templates — Apply a template (clone into DB)
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { SITES_TEMPLATES_CATALOG } from '@/lib/syncrolum/sites/templates-catalog';

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

const ApplyBody = z.object({
  templateId: z.string().min(1),
  name: z.string().trim().max(120).optional(),
  folderId: z.string().optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const url = new URL(req.url);
    const kind = url.searchParams.get('kind');

    let items = Array.isArray(SITES_TEMPLATES_CATALOG) ? SITES_TEMPLATES_CATALOG : [];
    if (kind) {
      const upperKind = kind.toUpperCase();
      items = items.filter((t) => t.kind === upperKind);
    }

    return NextResponse.json({ items });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const json = await req.json().catch(() => null);
    const parsed = ApplyBody.safeParse(json);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const { templateId, name: customName, folderId } = parsed.data;
    const template = SITES_TEMPLATES_CATALOG.find((t) => t.id === templateId);
    if (!template) {
      return jsonError('TEMPLATE_NOT_FOUND', 404);
    }

    const projectName = customName || template.name;
    const baseSlug = slugify(projectName) || 'projet';

    // ──────────────────────────────────────────────────────────
    // Cas 1 : Template de Blog
    // ──────────────────────────────────────────────────────────
    if (template.kind === 'BLOG') {
      let slug = baseSlug;
      for (let i = 0; i < 20; i++) {
        const existing = await prisma.blogSite.findFirst({
          where: { organizationId: auth.organizationId, slug },
          select: { id: true },
        });
        if (!existing) break;
        slug = `${baseSlug}-${i + 2}`;
      }

      const blogSite = await prisma.$transaction(async (tx) => {
        const blog = await tx.blogSite.create({
          data: {
            organizationId: auth.organizationId,
            title: projectName,
            slug,
            metaDescription: template.description,
            status: 'PUBLISHED',
          },
        });

        if (template.posts && template.posts.length > 0) {
          for (const post of template.posts) {
            await tx.blogPost.create({
              data: {
                blogSiteId: blog.id,
                organizationId: auth.organizationId,
                title: post.title,
                slug: post.slug,
                contentHtml: post.contentHtml,
                categories: post.categories,
                authorName: post.authorName,
                wordCount: post.wordCount,
                status: 'PUBLISHED',
                publishedAt: new Date(),
              },
            });
          }
        }

        return blog;
      });

      return NextResponse.json({ ok: true, blogSite, type: 'BLOG' }, { status: 201 });
    }

    // ──────────────────────────────────────────────────────────
    // Cas 2 : Tunnels, Sites Web, Boutiques (SiteProject)
    // ──────────────────────────────────────────────────────────
    let slug = baseSlug;
    for (let i = 0; i < 20; i++) {
      const existing = await prisma.siteProject.findFirst({
        where: { organizationId: auth.organizationId, slug },
        select: { id: true },
      });
      if (!existing) break;
      slug = `${baseSlug}-${i + 2}`;
    }

    const project = await prisma.$transaction(async (tx) => {
      const proj = await tx.siteProject.create({
        data: {
          organizationId: auth.organizationId,
          name: projectName,
          kind: template.kind,
          slug,
          folderId: folderId || null,
          status: 'DRAFT',
        },
      });

      if (template.pages && template.pages.length > 0) {
        for (const page of template.pages) {
          const pageSlug = page.path.replace(/^\//, '') || 'index';
          await tx.sitePage.create({
            data: {
              projectId: proj.id,
              name: page.name,
              path: page.path,
              slug: pageSlug,
              order: page.order,
              isPublished: true,
              contentJson: page.contentJson,
              blocksJson: [],
            },
          });
        }
      }

      return proj;
    });

    const fullProject = await prisma.siteProject.findUnique({
      where: { id: project.id },
      include: {
        pages: { orderBy: { order: 'asc' } },
        _count: { select: { pages: true } },
      },
    });

    return NextResponse.json({ ok: true, project: fullProject, type: 'PROJECT' }, { status: 201 });
  });
}
