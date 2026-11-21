export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';

const ScheduleSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).default('Heures de travail'),
  timezone: z.string().default('Africa/Abidjan'),
  isDefault: z.boolean().default(false),
  weeklyHours: z.any().default({
    mon: [{ start: '08:00', end: '17:00' }],
    tue: [{ start: '08:00', end: '17:00' }],
    wed: [{ start: '08:00', end: '17:00' }],
    thu: [{ start: '08:00', end: '17:00' }],
    fri: [{ start: '08:00', end: '17:00' }],
  }),
  dateOverrides: z.any().default([]),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    let items = await prisma.availabilitySchedule.findMany({
      where: { organizationId: auth.organizationId },
      include: {
        _count: { select: { calendars: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Auto-création du planning par défaut en français si inexistant
    if (items.length === 0) {
      const def = await prisma.availabilitySchedule.create({
        data: {
          organizationId: auth.organizationId,
          userId: auth.userId,
          name: 'Heures de travail',
          timezone: 'Africa/Abidjan',
          isDefault: true,
          weeklyHours: {
            mon: [{ start: '08:00', end: '17:00' }],
            tue: [{ start: '08:00', end: '17:00' }],
            wed: [{ start: '08:00', end: '17:00' }],
            thu: [{ start: '08:00', end: '17:00' }],
            fri: [{ start: '08:00', end: '17:00' }],
          },
          dateOverrides: [],
        },
        include: {
          _count: { select: { calendars: true } },
        },
      });
      items = [def];
    }

    return NextResponse.json({ items });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = ScheduleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;

    // Si nouveau schedule est par défaut, désactiver l'ancien
    if (d.isDefault) {
      await prisma.availabilitySchedule.updateMany({
        where: { organizationId: auth.organizationId, isDefault: true },
        data: { isDefault: false },
      });
    }

    const schedule = d.id
      ? await prisma.availabilitySchedule.update({
          where: { id: d.id },
          data: {
            name: d.name,
            timezone: d.timezone,
            isDefault: d.isDefault,
            weeklyHours: d.weeklyHours,
            dateOverrides: d.dateOverrides,
          },
        })
      : await prisma.availabilitySchedule.create({
          data: {
            organizationId: auth.organizationId,
            userId: auth.userId,
            name: d.name,
            timezone: d.timezone,
            isDefault: d.isDefault,
            weeklyHours: d.weeklyHours,
            dateOverrides: d.dateOverrides,
          },
        });

    return NextResponse.json({ ok: true, schedule }, { status: 201 });
  });
}

export async function PATCH(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const id = body?.id;
    if (!id || typeof id !== 'string') return jsonError('MISSING_SCHEDULE_ID', 400);

    const existing = await prisma.availabilitySchedule.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!existing) return jsonError('SCHEDULE_NOT_FOUND', 404);

    const parsed = ScheduleSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;
    if (d.isDefault) {
      await prisma.availabilitySchedule.updateMany({
        where: { organizationId: auth.organizationId, isDefault: true },
        data: { isDefault: false },
      });
    }

    const data: Prisma.AvailabilityScheduleUpdateInput = {};
    if (d.name !== undefined) data.name = d.name;
    if (d.timezone !== undefined) data.timezone = d.timezone;
    if (d.isDefault !== undefined) data.isDefault = d.isDefault;
    if (d.weeklyHours !== undefined) data.weeklyHours = d.weeklyHours;
    if (d.dateOverrides !== undefined) data.dateOverrides = d.dateOverrides;

    const updated = await prisma.availabilitySchedule.update({
      where: { id },
      data,
    });

    return NextResponse.json({ ok: true, schedule: updated });
  });
}

export async function DELETE(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return jsonError('MISSING_SCHEDULE_ID', 400);

    const schedule = await prisma.availabilitySchedule.findFirst({
      where: { id, organizationId: auth.organizationId },
    });
    if (!schedule) return jsonError('SCHEDULE_NOT_FOUND', 404);

    if (schedule.isDefault) {
      return jsonError('CANNOT_DELETE_DEFAULT_SCHEDULE', 400);
    }

    await prisma.availabilitySchedule.delete({ where: { id } });
    return NextResponse.json({ ok: true, deletedId: id });
  });
}
