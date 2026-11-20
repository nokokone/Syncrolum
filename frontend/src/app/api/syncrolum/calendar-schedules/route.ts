export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../_helpers';
import { Prisma } from '@prisma/client';

const ScheduleDaySchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().default('08:00'),
  endTime: z.string().default('17:00'),
  isActive: z.boolean().default(true),
});

const ScheduleOverrideSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  isUnavailable: z.boolean().default(false),
  startTime: z.string().optional().nullable(),
  endTime: z.string().optional().nullable(),
  intervals: z
    .array(z.object({ start: z.string(), end: z.string() }))
    .optional()
    .nullable(),
});

const UpsertScheduleSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(100),
  timezone: z.string().default('Africa/Abidjan'),
  isDefault: z.boolean().default(false),
  days: z.array(ScheduleDaySchema).default([]),
  overrides: z.array(ScheduleOverrideSchema).default([]),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const schedules = await prisma.calendarSchedule.findMany({
      where: { organizationId: auth.organizationId },
      include: {
        days: { orderBy: { dayOfWeek: 'asc' } },
        overrides: { orderBy: { date: 'asc' } },
        _count: { select: { calendars: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ items: schedules });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = UpsertScheduleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      let scheduleId = d.id;

      if (d.isDefault) {
        await tx.calendarSchedule.updateMany({
          where: { organizationId: auth.organizationId },
          data: { isDefault: false },
        });
      }

      if (scheduleId) {
        const existing = await tx.calendarSchedule.findFirst({
          where: { id: scheduleId, organizationId: auth.organizationId },
        });
        if (!existing) throw new Error('SCHEDULE_NOT_FOUND');

        await tx.calendarSchedule.update({
          where: { id: scheduleId },
          data: {
            name: d.name,
            timezone: d.timezone,
            isDefault: d.isDefault,
          },
        });

        await tx.calendarScheduleDay.deleteMany({ where: { scheduleId } });
        await tx.calendarScheduleOverride.deleteMany({ where: { scheduleId } });
      } else {
        const created = await tx.calendarSchedule.create({
          data: {
            organizationId: auth.organizationId,
            userId: auth.userId,
            name: d.name,
            timezone: d.timezone,
            isDefault: d.isDefault,
          },
        });
        scheduleId = created.id;
      }

      if (d.days.length > 0) {
        await tx.calendarScheduleDay.createMany({
          data: d.days.map((day) => ({
            scheduleId: scheduleId!,
            dayOfWeek: day.dayOfWeek,
            startTime: day.startTime,
            endTime: day.endTime,
            isActive: day.isActive,
          })),
        });
      }

      if (d.overrides.length > 0) {
        await tx.calendarScheduleOverride.createMany({
          data: d.overrides.map((ov) => ({
            scheduleId: scheduleId!,
            date: ov.date,
            isUnavailable: ov.isUnavailable,
            startTime: ov.startTime ?? null,
            endTime: ov.endTime ?? null,
            intervals: ov.intervals ? (ov.intervals as Prisma.InputJsonValue) : Prisma.JsonNull,
          })),
        });
      }

      return tx.calendarSchedule.findUnique({
        where: { id: scheduleId },
        include: {
          days: { orderBy: { dayOfWeek: 'asc' } },
          overrides: { orderBy: { date: 'asc' } },
          _count: { select: { calendars: true } },
        },
      });
    });

    return NextResponse.json({ ok: true, schedule: result });
  });
}
