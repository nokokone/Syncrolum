export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../_helpers';

const UpsertRoomSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(100),
  description: z.string().max(1000).optional().nullable(),
  totalCapacity: z.number().int().min(1).default(1),
  calendarIds: z.array(z.string()).default([]),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const rooms = await prisma.calendarRoom.findMany({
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

    return NextResponse.json({ items: rooms });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = UpsertRoomSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;

    const room = await prisma.$transaction(async (tx) => {
      let roomId = d.id;
      if (roomId) {
        const existing = await tx.calendarRoom.findFirst({
          where: { id: roomId, organizationId: auth.organizationId },
        });
        if (!existing) throw new Error('ROOM_NOT_FOUND');

        await tx.calendarRoom.update({
          where: { id: roomId },
          data: {
            name: d.name,
            description: d.description ?? null,
            totalCapacity: d.totalCapacity,
          },
        });

        await tx.calendarRoomAssignment.deleteMany({ where: { roomId } });
      } else {
        const created = await tx.calendarRoom.create({
          data: {
            organizationId: auth.organizationId,
            name: d.name,
            description: d.description ?? null,
            totalCapacity: d.totalCapacity,
          },
        });
        roomId = created.id;
      }

      if (d.calendarIds.length > 0) {
        await tx.calendarRoomAssignment.createMany({
          data: d.calendarIds.map((cId) => ({
            roomId: roomId!,
            calendarId: cId,
          })),
        });
      }

      return tx.calendarRoom.findUnique({
        where: { id: roomId },
        include: {
          calendars: {
            include: { calendar: { select: { id: true, name: true } } },
          },
        },
      });
    });

    return NextResponse.json({ ok: true, room });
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

    const existing = await prisma.calendarRoom.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

    await prisma.calendarRoom.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
