// GET /api/public/booking/[orgSlug]/slots?from=YYYY-MM-DD&to=YYYY-MM-DD
//
// Returns the available slots per day in the given window. Window max is
// `maxDaysAhead` from the org's BookingSettings.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import {
  mergeConfig,
  computeSlotsForDay,
  addDaysISO,
  todayInTimezone,
} from '@/lib/syncrolum/booking';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ orgSlug: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const { orgSlug } = await params;
    const org = await prisma.organization.findUnique({
      where: { slug: orgSlug },
      select: { id: true, name: true, bookingSettings: true },
    });
    if (!org) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    const cfg = mergeConfig(org.bookingSettings);
    if (!cfg.enabled) {
      return NextResponse.json({ error: 'BOOKING_DISABLED' }, { status: 403 });
    }

    const today = todayInTimezone(cfg.timezone);
    const url = new URL(req.url);
    const from = url.searchParams.get('from') ?? today;
    const requestedTo = url.searchParams.get('to') ?? addDaysISO(from, 13);
    const hardTo = addDaysISO(today, cfg.maxDaysAhead);
    const to = requestedTo > hardTo ? hardTo : requestedTo;

    // Pull all appointments overlapping the window so overlap checks are cheap.
    const windowStart = new Date(`${from}T00:00:00.000Z`);
    const windowEnd = new Date(`${to}T23:59:59.999Z`);
    const appointments = await prisma.appointment.findMany({
      where: {
        organizationId: org.id,
        status: { not: 'CANCELLED' },
        startAt: { lte: windowEnd },
        endAt: { gte: windowStart },
      },
      select: { startAt: true, endAt: true },
    });
    const blocked = appointments.map((a) => ({
      startUtcIso: a.startAt.toISOString(),
      endUtcIso: a.endAt.toISOString(),
    }));

    // Walk each day in [from, to].
    const days: Array<{ date: string; slots: ReturnType<typeof computeSlotsForDay> }> = [];
    let cursor = from;
    while (cursor <= to) {
      days.push({ date: cursor, slots: computeSlotsForDay(cursor, cfg, blocked) });
      cursor = addDaysISO(cursor, 1);
    }

    return NextResponse.json({
      organization: { name: org.name, timezone: cfg.timezone },
      slotMinutes: cfg.slotMinutes,
      pageTitle: cfg.pageTitle,
      pageDescription: cfg.pageDescription,
      days,
    });
  });
}
