export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const ResourceSchema = z.object({
  id: z.string().optional(),
  kind: z.enum(['ROOM', 'EQUIPMENT']),
  name: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional().nullable(),
  totalCapacity: z.number().int().min(1).default(1),
  outOfServiceQty: z.number().int().min(0).default(0),
  calendarIdsJson: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const kind = searchParams.get('kind'); // ROOM | EQUIPMENT
    const search = searchParams.get('search');

    const where: Prisma.CalendarResourceWhereInput = {
      organizationId: auth.organizationId,
      isActive: true,
    };

    if (kind === 'ROOM' || kind === 'EQUIPMENT') {
      where.kind = kind;
    }

    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }

    const items = await prisma.calendarResource.findMany({
      where,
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

    const body = await req.json().catch(() => null);
    const parsed = ResourceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;

    const resource = await prisma.calendarResource.create({
      data: {
        organizationId: auth.organizationId,
        kind: d.kind,
        name: d.name,
        description: d.description ?? null,
        totalCapacity: d.totalCapacity,
        outOfServiceQty: d.outOfServiceQty,
        calendarIdsJson: d.calendarIdsJson,
        isActive: d.isActive,
      },
    });

    return NextResponse.json({ ok: true, resource }, { status: 201 });
  });
}

export async function PATCH(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const id = body?.id;
    if (!id || typeof id !== 'string') return jsonError('MISSING_RESOURCE_ID', 400);

    const existing = await prisma.calendarResource.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('RESOURCE_NOT_FOUND', 404);

    const parsed = ResourceSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const data: Prisma.CalendarResourceUpdateInput = {};
    if (d.name !== undefined) data.name = d.name;
    if (d.description !== undefined) data.description = d.description;
    if (d.totalCapacity !== undefined) data.totalCapacity = d.totalCapacity;
    if (d.outOfServiceQty !== undefined) data.outOfServiceQty = d.outOfServiceQty;
    if (d.calendarIdsJson !== undefined) data.calendarIdsJson = d.calendarIdsJson;
    if (d.isActive !== undefined) data.isActive = d.isActive;

    const updated = await prisma.calendarResource.update({
      where: { id },
      data,
    });

    return NextResponse.json({ ok: true, resource: updated });
  });
}

export async function DELETE(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return jsonError('MISSING_RESOURCE_ID', 400);

    const resource = await prisma.calendarResource.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!resource) return jsonError('RESOURCE_NOT_FOUND', 404);

    await prisma.calendarResource.delete({ where: { id } });
    return NextResponse.json({ ok: true, deletedId: id });
  });
}
