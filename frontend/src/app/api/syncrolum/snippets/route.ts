// GET  /api/syncrolum/snippets - list for current org
// POST /api/syncrolum/snippets - create. Slug auto from name; "{{snippet:<slug>}}"
// is the shortcode templates will expand to the body at send time.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

const CreateBody = z.object({
  name: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(20_000),
  description: z.string().trim().max(400).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(48)
    .regex(/^[a-z0-9_]+$/)
    .optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const items = await prisma.snippet.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 500,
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
    let slug = d.slug ?? slugify(d.name) ?? '';
    if (!slug) slug = 'snippet';
    for (let i = 0; i < 20; i++) {
      const existing = await prisma.snippet.findFirst({
        where: { organizationId: auth.organizationId, slug },
        select: { id: true },
      });
      if (!existing) break;
      slug = `${slugify(d.name) || 'snippet'}_${i + 2}`;
    }
    const snippet = await prisma.snippet.create({
      data: {
        organizationId: auth.organizationId,
        slug,
        name: d.name,
        body: d.body,
        description: d.description ?? null,
      },
    });
    return NextResponse.json({ ok: true, snippet }, { status: 201 });
  });
}
