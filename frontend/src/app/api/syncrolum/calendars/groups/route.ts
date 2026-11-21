export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const GroupSchema = z.object({
  name: z.string().trim().min(1).max(200),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/),
  description: z.string().max(2000).optional().nullable(),
  template: z.enum(['NEO', 'CLASSIC']).default('NEO'),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const groups = await prisma.calendarGroup.findMany({
      where: { organizationId: auth.organizationId },
      include: {
        _count: { select: { calendars: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ items: groups });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = GroupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const existing = await prisma.calendarGroup.findUnique({
      where: {
        organizationId_slug: {
          organizationId: auth.organizationId,
          slug: d.slug,
        },
      },
    });

    if (existing) return jsonError('SLUG_ALREADY_EXISTS', 409);

    const group = await prisma.calendarGroup.create({
      data: {
        organizationId: auth.organizationId,
        name: d.name,
        slug: d.slug,
        description: d.description ?? null,
        template: d.template,
        layoutTemplate: d.template,
      },
    });

    return NextResponse.json({ ok: true, group }, { status: 201 });
  });
}

export async function PATCH(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const id = body?.id;
    if (!id || typeof id !== 'string') return jsonError('MISSING_GROUP_ID', 400);

    const group = await prisma.calendarGroup.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!group) return jsonError('GROUP_NOT_FOUND', 404);

    const parsed = GroupSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const data: Prisma.CalendarGroupUpdateInput = {};
    if (d.name !== undefined) data.name = d.name;
    if (d.slug !== undefined) data.slug = d.slug;
    if (d.description !== undefined) data.description = d.description;
    if (d.template !== undefined) {
      data.template = d.template;
      data.layoutTemplate = d.template;
    }

    const updated = await prisma.calendarGroup.update({
      where: { id: group.id },
      data,
    });

    return NextResponse.json({ ok: true, group: updated });
  });
}

export async function DELETE(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return jsonError('MISSING_GROUP_ID', 400);

    const group = await prisma.calendarGroup.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!group) return jsonError('GROUP_NOT_FOUND', 404);

    await prisma.calendarGroup.delete({ where: { id: group.id } });
    return NextResponse.json({ ok: true, deletedId: id });
  });
}
