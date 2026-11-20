export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../_helpers';

const UpsertEquipmentSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(100),
  description: z.string().max(1000).optional().nullable(),
  totalQuantity: z.number().int().min(1).default(1),
  outOfServiceQuantity: z.number().int().min(0).default(0),
  calendarIds: z.array(z.string()).default([]),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const items = await prisma.calendarEquipment.findMany({
      where: { organizationId: auth.organizationId },
      include: {
        calendars: {
          include: {
            calendar: { select: { id: true, name: true } },
          },
        },
      },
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
    const parsed = UpsertEquipmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;

    const equipment = await prisma.$transaction(async (tx) => {
      let eqId = d.id;
      if (eqId) {
        const existing = await tx.calendarEquipment.findFirst({
          where: { id: eqId, organizationId: auth.organizationId },
        });
        if (!existing) throw new Error('EQUIPMENT_NOT_FOUND');

        await tx.calendarEquipment.update({
          where: { id: eqId },
          data: {
            name: d.name,
            description: d.description ?? null,
            totalQuantity: d.totalQuantity,
            outOfServiceQuantity: d.outOfServiceQuantity,
          },
        });

        await tx.calendarEquipmentAssignment.deleteMany({ where: { equipmentId: eqId } });
      } else {
        const created = await tx.calendarEquipment.create({
          data: {
            organizationId: auth.organizationId,
            name: d.name,
            description: d.description ?? null,
            totalQuantity: d.totalQuantity,
            outOfServiceQuantity: d.outOfServiceQuantity,
          },
        });
        eqId = created.id;
      }

      if (d.calendarIds.length > 0) {
        await tx.calendarEquipmentAssignment.createMany({
          data: d.calendarIds.map((cId) => ({
            equipmentId: eqId!,
            calendarId: cId,
          })),
        });
      }

      return tx.calendarEquipment.findUnique({
        where: { id: eqId },
        include: {
          calendars: {
            include: { calendar: { select: { id: true, name: true } } },
          },
        },
      });
    });

    return NextResponse.json({ ok: true, equipment });
  });
}

export async function DELETE(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'MISSING_ID' }, { status: 400 });

    const existing = await prisma.calendarEquipment.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

    await prisma.calendarEquipment.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
