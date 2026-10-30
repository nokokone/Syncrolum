// GET  /api/syncrolum/affiliates - list affiliates for current org
// POST /api/syncrolum/affiliates - add one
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

function randomSlug(len = 8): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

const CreateBody = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().email().max(200),
  payoutEmail: z.string().trim().toLowerCase().email().max(200).optional(),
  commissionRate: z.number().int().min(0).max(100).optional(),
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
    const items = await prisma.affiliate.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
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
    let slug = d.slug ?? slugify(d.name);
    if (!slug) slug = randomSlug();
    for (let i = 0; i < 20; i++) {
      const existing = await prisma.affiliate.findUnique({
        where: { slug },
        select: { id: true },
      });
      if (!existing) break;
      slug = i < 10 ? `${slugify(d.name) || 'aff'}-${i + 2}` : randomSlug();
    }
    const affiliate = await prisma.affiliate.create({
      data: {
        organizationId: auth.organizationId,
        slug,
        name: d.name,
        email: d.email,
        payoutEmail: d.payoutEmail ?? null,
        commissionRate: d.commissionRate ?? 20,
      },
    });
    return NextResponse.json({ ok: true, affiliate }, { status: 201 });
  });
}
