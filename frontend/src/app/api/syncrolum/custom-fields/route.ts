// GET  /api/syncrolum/custom-fields — list definitions for current org
// POST /api/syncrolum/custom-fields — create a new definition
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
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

const FIELD_TYPES = ['text', 'number', 'date', 'url', 'select'] as const;

const CreateBody = z.object({
  label: z.string().trim().min(1).max(120),
  type: z.enum(FIELD_TYPES),
  options: z.array(z.string().min(1).max(60)).max(50).optional(),
  requiredField: z.boolean().optional(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;
    const items = await prisma.customField.findMany({
      where: { organizationId: auth.organizationId },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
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

    if (d.type === 'select' && (!d.options || d.options.length === 0)) {
      return jsonError('OPTIONS_REQUIRED_FOR_SELECT', 400);
    }

    // Unique slug per org — append -2, -3, … on collision up to 20 tries.
    const base = slugify(d.label) || 'field';
    let slug = base;
    for (let i = 0; i < 20; i++) {
      const existing = await prisma.customField.findFirst({
        where: { organizationId: auth.organizationId, slug },
        select: { id: true },
      });
      if (!existing) break;
      slug = `${base}_${i + 2}`;
    }

    const maxPos = await prisma.customField.aggregate({
      where: { organizationId: auth.organizationId },
      _max: { position: true },
    });

    const field = await prisma.customField.create({
      data: {
        organizationId: auth.organizationId,
        slug,
        label: d.label,
        type: d.type,
        options:
          d.type === 'select' && d.options
            ? (d.options as unknown as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        requiredField: d.requiredField ?? false,
        position: (maxPos._max.position ?? -1) + 1,
      },
    });
    return NextResponse.json({ ok: true, field }, { status: 201 });
  });
}
