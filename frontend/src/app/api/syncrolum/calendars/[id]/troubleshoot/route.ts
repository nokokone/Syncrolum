export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';
import {
  computeAvailabilityWithDiagnostics,
  type TimeInterval,
} from '@/lib/syncrolum/calendar/availability-engine';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get('date') || new Date().toISOString().substring(0, 10);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      return jsonError('INVALID_DATE_FORMAT', 400);
    }

    const calendar = await prisma.calendar.findFirst({
      where: { id, organizationId: auth.organizationId },
      include: {
        schedule: {
          include: {
            days: true,
            overrides: true,
          },
        },
        staff: true,
      },
    });

    if (!calendar) return jsonError('CALENDAR_NOT_FOUND', 404);

    const dayStart = new Date(`${dateParam}T00:00:00.000Z`);
    const dayEnd = new Date(`${dateParam}T23:59:59.999Z`);

    const existingAppointments = await prisma.appointment.findMany({
      where: {
        calendarId: calendar.id,
        status: { notIn: ['CANCELLED'] },
        startAt: { gte: dayStart, lte: dayEnd },
      },
      select: {
        id: true,
        startAt: true,
        endAt: true,
        status: true,
        assignedToUserId: true,
      },
    });

    const scheduleDays = (calendar.schedule?.days || []).map((d) => {
      const intervals = Array.isArray(d.intervals)
        ? (d.intervals as unknown as TimeInterval[])
        : [{ start: '08:00', end: '17:00' }];
      return {
        dayOfWeek: d.dayOfWeek,
        isEnabled: d.isEnabled,
        intervals,
      };
    });

    const scheduleOverrides = (calendar.schedule?.overrides || []).map((o) => {
      const intervals = Array.isArray(o.intervals)
        ? (o.intervals as unknown as TimeInterval[])
        : null;
      const dateStr =
        typeof o.date === 'string'
          ? o.date
          : (o.date as unknown as Date).toISOString().substring(0, 10);
      return {
        date: dateStr,
        isAvailable: o.isAvailable,
        intervals,
      };
    });

    const durationsMinutes: number[] = Array.isArray(calendar.durationsMinutesJson)
      ? (calendar.durationsMinutesJson as number[])
      : [calendar.meetingIntervalMinutes || 30];

    const diagnostics = computeAvailabilityWithDiagnostics({
      targetDate: dateParam,
      timezone: 'Africa/Abidjan',
      scheduleDays,
      scheduleOverrides,
      rules: {
        meetingIntervalMinutes: calendar.meetingIntervalMinutes,
        durationsMinutes,
        minNoticeHours: calendar.minNoticeHours,
        dateRangeDays: calendar.dateRangeDays,
        countAvailableDaysOnly: calendar.countAvailableDaysOnly,
        preBufferMinutes: calendar.preBufferMinutes,
        postBufferMinutes: calendar.postBufferMinutes,
        maxBookingsPerDay: calendar.maxBookingsPerDay,
        maxBookingsPerSlot: calendar.maxBookingsPerSlot,
        lookBusyPercentage: calendar.lookBusyPercentage,
        type: calendar.type,
      },
      staff: calendar.staff.map((s) => ({
        userId: s.userId,
        priority: s.priority,
        locationType: s.locationType,
        locationUrl: s.locationUrl,
        phoneOrAddress: s.phoneOrAddress,
        customLabel: s.customLabel,
        isActive: true,
      })),
      existingAppointments: existingAppointments.map((a) => ({
        id: a.id,
        startAt: a.startAt,
        endAt: a.endAt,
        status: a.status,
        assignedToUserId: a.assignedToUserId,
      })),
      startDate: dayStart,
      endDate: dayEnd,
    });

    return NextResponse.json({
      ok: true,
      calendarName: calendar.name,
      calendarSlug: calendar.slug,
      diagnostics,
    });
  });
}
