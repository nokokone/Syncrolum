// GET  /api/syncrolum/forms  — list
// POST /api/syncrolum/forms  — create a simple form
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
    .slice(0, 48);
}

const FieldSchema = z.object({
  id: z.string().min(1).max(60),
  type: z.enum(['text', 'email', 'phone', 'textarea']),
  label: z.string().min(1).max(120),
  required: z.boolean().optional(),
  placeholder: z.string().max(120).optional(),
});

const CreateBody = z.object({
  name: z.string().trim().min(1).max(120),
  fields: z.array(FieldSchema).min(1).max(30),
  thankYouText: z.string().max(1000).optional().nullable(),
  isPublished: z.boolean().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const items = await prisma.form.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { _count: { select: { submissions: true } } },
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
    const base = slugify(d.name) || 'form';
    let slug = base;
    for (let i = 0; i < 20; i++) {
      const existing = await prisma.form.findUnique({ where: { slug }, select: { id: true } });
      if (!existing) break;
      slug = `${base}-${i + 2}`;
    }
    const form = await prisma.form.create({
      data: {
        organizationId: auth.organizationId,
        slug,
        name: d.name,
        fields: d.fields,
        thankYouText: d.thankYouText ?? null,
        isPublished: d.isPublished ?? false,
      },
    });
    return NextResponse.json({ ok: true, form }, { status: 201 });
  });
}
