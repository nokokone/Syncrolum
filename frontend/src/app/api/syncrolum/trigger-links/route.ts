// GET  /api/syncrolum/trigger-links - list for current org
// POST /api/syncrolum/trigger-links - create (slug auto-generated, collision-safe)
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
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

function randomSlug(length = 8): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

const CreateBody = z.object({
  name: z.string().trim().min(1).max(120),
  destinationUrl: z.string().trim().url().max(2000),
  description: z.string().trim().max(400).optional(),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const items = await prisma.triggerLink.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 200,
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

    // Resolve a unique slug (global unique). Start from user-supplied,
    // then slugify(name), then random fallback. Collision retry up to 20.
    let slug = d.slug ?? slugify(d.name) ?? '';
    if (!slug) slug = randomSlug();
    for (let i = 0; i < 20; i++) {
      const existing = await prisma.triggerLink.findUnique({
        where: { slug },
        select: { id: true },
      });
      if (!existing) break;
      slug = i < 10 ? `${slugify(d.name) || 'link'}-${i + 2}` : randomSlug();
    }

    const link = await prisma.triggerLink.create({
      data: {
        organizationId: auth.organizationId,
        slug,
        name: d.name,
        destinationUrl: d.destinationUrl,
        description: d.description ?? null,
      },
    });
    return NextResponse.json({ ok: true, link }, { status: 201 });
  });
}
