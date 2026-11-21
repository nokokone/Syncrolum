export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import {
  computeAvailability,
  type AvailableSlot,
} from '@/lib/syncrolum/calendar/availability-engine';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const { slug } = await context.params;
    if (!slug) return NextResponse.json({ error: 'MISSING_SLUG' }, { status: 400 });

    const calendar = await prisma.calendar.findFirst({
      where: {
        OR: [{ slug }, { id: slug }],
        isActive: true,
      },
      include: {
        organization: { select: { id: true, name: true } },
        schedule: {
          include: {
            days: true,
            overrides: true,
          },
        },
        staff: {
          include: {
            user: { select: { id: true, name: true, avatarUrl: true } },
          },
        },
      },
    });

    if (!calendar) {
      return NextResponse.json({ error: 'CALENDAR_NOT_FOUND' }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get('date'); // YYYY-MM-DD
    const durationParam = searchParams.get('duration'); // in minutes
    const tokenParam = searchParams.get('token');

    // Vérifier si le One-Time Link est déjà expiré / consommé
    if (tokenParam) {
      const link = await prisma.calendarOneTimeLink.findFirst({
        where: { token: tokenParam, calendarId: calendar.id },
      });
      if (link && link.usedAt) {
        return NextResponse.json(
          {
            error: 'LINK_EXPIRED',
            message: 'Ce lien de réservation à usage unique a déjà été utilisé.',
          },
          { status: 410 },
        );
      }
    }

    const durationsMinutes: number[] = Array.isArray(calendar.durationsMinutesJson)
      ? (calendar.durationsMinutesJson as number[])
      : [30];

    let slots: AvailableSlot[] = [];

    if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      const duration = durationParam ? parseInt(durationParam, 10) : durationsMinutes[0] || 30;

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
          ? (d.intervals as Array<{ start: string; end: string }>)
          : [{ start: '08:00', end: '17:00' }];
        return {
          dayOfWeek: d.dayOfWeek,
          isEnabled: d.isEnabled,
          intervals,
        };
      });

      const scheduleOverrides = (calendar.schedule?.overrides || []).map((o) => {
        const intervals = Array.isArray(o.intervals)
          ? (o.intervals as Array<{ start: string; end: string }>)
          : null;
        return {
          date: o.date.toISOString().slice(0, 10),
          isAvailable: o.isAvailable,
          intervals,
        };
      });

      const staffMembers = calendar.staff.map((s) => ({
        userId: s.userId,
        priority: s.priority,
        locationType: s.locationType,
        isActive: true,
      }));

      const existingAppointmentsFormatted = existingAppointments.map((a) => ({
        id: a.id,
        startAt: a.startAt.toISOString(),
        endAt: a.endAt.toISOString(),
        status: a.status,
        assignedToUserId: a.assignedToUserId ?? null,
      }));

      const dayResult = computeAvailability({
        timezone: calendar.schedule?.timezone || 'Africa/Abidjan',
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
        staff: staffMembers,
        existingAppointments: existingAppointmentsFormatted,
        startDate: dateParam,
        endDate: dateParam,
        requestedDurationMinutes: duration,
        visitorSeed: calendar.id,
      });

      if (dayResult && dayResult.length > 0 && dayResult[0]) {
        slots = dayResult[0].slots;
      }
    }

    return NextResponse.json({
      calendar: {
        id: calendar.id,
        name: calendar.name,
        slug: calendar.slug,
        description: calendar.description,
        logoUrl: calendar.logoUrl,
        orgName: calendar.organization.name,
        color: calendar.color,
        type: calendar.type,
        durationsMinutes,
        meetingIntervalMinutes: calendar.meetingIntervalMinutes,
        themeStyle: calendar.themeStyle,
        primaryColor: calendar.primaryColor,
        backgroundColor: calendar.backgroundColor,
        buttonText: calendar.buttonText,
        stickyContactEnabled: calendar.stickyContactEnabled,
        consentBoxEnabled: calendar.consentBoxEnabled,
        consentText: calendar.consentText,
        guestPolicy: calendar.guestPolicy,
        confirmationType: calendar.confirmationType,
        confirmationMessage: calendar.confirmationMessage,
        redirectUrl: calendar.redirectUrl,
        paymentRequired: calendar.paymentRequired,
        totalPriceCents: calendar.totalPriceCents,
        currency: calendar.currency,
        depositType: calendar.depositType,
        depositValue: calendar.depositValue,
        timezone: calendar.schedule?.timezone || 'Africa/Abidjan',
      },
      slots,
    });
  });
}
