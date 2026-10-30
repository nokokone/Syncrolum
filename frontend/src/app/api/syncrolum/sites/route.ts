// GET  /api/syncrolum/sites — list sites in the caller's organization
// POST /api/syncrolum/sites — create a new site + default home page
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import type { Prisma } from '@prisma/client';
import { requireUserAndOrg, jsonError } from '../_helpers';
import { blockTemplate } from '@/lib/syncrolum/site-blocks';
import { getTemplate } from '@/lib/syncrolum/site-templates';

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
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400).optional(),
  templateId: z.string().trim().min(1).max(60).optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const items = await prisma.site.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { pages: true } } },
    });
    return NextResponse.json({ items });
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
    const d = parsed.data;

    // Site slugs are globally unique (public URL /s/<slug>). Retry up to
    // 20 times with a numeric suffix on collision.
    const base = slugify(d.name) || 'site';
    let slug = base;
    for (let i = 0; i < 20; i++) {
      const existing = await prisma.site.findUnique({
        where: { slug },
        select: { id: true },
      });
      if (!existing) break;
      slug = `${base}-${i + 2}`;
    }

    // Resolve the template (if any). Unknown ids silently fall back to the
    // default single-page bootstrap, so an outdated client doesn't 400.
    const template = d.templateId ? getTemplate(d.templateId) : null;

    // Create site + its template-defined pages in one tx. First page's slug
    // is forced to "accueil" so the "View live" link in the admin always
    // resolves, even when the template labels the home page differently.
    const site = await prisma.$transaction(async (tx) => {
      const s = await tx.site.create({
        data: {
          organizationId: auth.organizationId,
          slug,
          name: d.name,
          description: d.description ?? null,
        },
      });
      const pages = template?.pages ?? [
        {
          title: 'Accueil',
          slug: 'accueil',
          blocks: [blockTemplate('hero'), blockTemplate('features'), blockTemplate('cta')],
        },
      ];
      for (const [i, p] of pages.entries()) {
        await tx.sitePage.create({
          data: {
            siteId: s.id,
            slug: i === 0 ? 'accueil' : p.slug,
            title: p.title,
            blocksJson: p.blocks as unknown as Prisma.InputJsonValue,
          },
        });
      }
      return s;
    });

    return NextResponse.json({ ok: true, site }, { status: 201 });
  });
}
