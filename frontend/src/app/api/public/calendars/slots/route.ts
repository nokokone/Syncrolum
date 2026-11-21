export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import {
  computeAvailableSlots,
  type CalendarBookingRules,
} from '@/lib/syncrolum/calendars/slot-engine';

export async function GET(req: NextRequest): Promise<Response> {
  const { searchParams } = new URL(req.url);
  const calendarId = searchParams.get('calendarId');
  const calendarSlug = searchParams.get('calendarSlug');
  const orgSlug = searchParams.get('orgSlug');
  const month = searchParams.get('month'); // "YYYY-MM"
  const startParam = searchParams.get('dateRangeStart');
  const endParam = searchParams.get('dateRangeEnd');
  const durationMinParam = searchParams.get('durationMin');
  const timezone = searchParams.get('timezone') || 'Africa/Abidjan';

  let calendar = null;

  if (calendarId) {
    calendar = await prisma.calendar.findUnique({
      where: { id: calendarId },
      include: {
        availabilitySchedule: true,
        schedule: {
          include: { days: true, overrides: true },
        },
        staff: true,
        appointments: {
          where: {
            status: { notIn: ['CANCELLED', 'NOSHOW'] },
          },
        },
      },
    });
  } else if (calendarSlug && orgSlug) {
    const org = await prisma.organization.findUnique({ where: { slug: orgSlug } });
    if (org) {
      calendar = await prisma.calendar.findUnique({
        where: {
          organizationId_slug: {
            organizationId: org.id,
            slug: calendarSlug,
          },
        },
        include: {
          availabilitySchedule: true,
          schedule: {
            include: { days: true, overrides: true },
          },
          staff: true,
          appointments: {
            where: {
              status: { notIn: ['CANCELLED', 'NOSHOW'] },
            },
          },
        },
      });
    }
  }

  if (!calendar) {
    return NextResponse.json({ error: 'CALENDAR_NOT_FOUND' }, { status: 404 });
  }

  // Définir la plage de dates
  let dateRangeStart: Date;
  let dateRangeEnd: Date;

  if (startParam && endParam) {
    dateRangeStart = new Date(startParam);
    dateRangeEnd = new Date(endParam);
  } else if (month) {
    const parts = month.split('-').map(Number);
    const y = parts[0] ?? 2026;
    const m = parts[1] ?? 1;
    dateRangeStart = new Date(Date.UTC(y, m - 1, 1));
    dateRangeEnd = new Date(Date.UTC(y, m, 0, 23, 59, 59));
  } else {
    // Par défaut : aujourd'hui + 14 jours
    dateRangeStart = new Date();
    dateRangeEnd = new Date(Date.now() + 14 * 24 * 3600 * 1000);
  }

  const durationMin = durationMinParam ? parseInt(durationMinParam, 10) : undefined;

  const slots = computeAvailableSlots({
    calendar: {
      ...calendar,
      bookingRulesJson: calendar.bookingRulesJson as unknown as CalendarBookingRules,
      availabilitySchedule: calendar.availabilitySchedule,
      schedule: calendar.schedule,
    },
    dateRangeStart,
    dateRangeEnd,
    ...(durationMin !== undefined ? { durationMin } : {}),
    timezone,
    troubleshooting: false,
  });

  return NextResponse.json({
    ok: true,
    calendar: {
      id: calendar.id,
      name: calendar.name,
      slug: calendar.slug,
      color: calendar.color,
      totalPriceCents: calendar.totalPriceCents,
      currency: calendar.currency,
      paymentRequired: calendar.paymentRequired,
      paymentConfigJson: calendar.paymentConfigJson,
    },
    slots,
  });
}
