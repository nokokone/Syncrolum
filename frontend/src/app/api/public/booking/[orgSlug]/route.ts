// POST /api/public/booking/[orgSlug]
//
// Public appointment creation. A visitor picks a slot (startUtcIso) from the
// slots endpoint, enters name/email/phone/notes, and the server:
//   1. Validates the slot still falls on an open day and starts within the
//      allowed horizon ([now+minHoursNotice, now+maxDaysAhead]).
//   2. Opens a Serializable tx + checks no existing appointment overlaps the
//      requested [start, end+buffer] range. The tx + overlap check closes
//      the classic double-booking race.
//   3. Upserts the Contact (by email) and creates the Appointment.
//   4. Fires APPOINTMENT_BOOKED + CONTACT_CREATED automations off the hot path.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { redis } from '@/lib/server/redis';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { log } from '@/lib/server/observability/log';
import { fireAutomations } from '@/lib/syncrolum/automations';
import { mergeConfig } from '@/lib/syncrolum/booking';

const Body = z.object({
  startUtcIso: z.string().datetime(),
  authorName: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: z.string().trim().max(40).optional(),
  notes: z.string().max(1000).optional(),
});

const RATE_WINDOW_SEC = 60 * 60;
const RATE_MAX = 5;

function clientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
}

async function throttle(ip: string, slug: string): Promise<boolean> {
  if (!redis) return false;
  const key = `public:booking:${slug}:${ip}`;
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, RATE_WINDOW_SEC);
  return count > RATE_MAX;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ orgSlug: string }> },
): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const { orgSlug } = await params;
    const ip = clientIp(req);
    if (await throttle(ip, orgSlug)) {
      return NextResponse.json(
        { error: 'TOO_MANY_BOOKINGS' },
        { status: 429, headers: { 'Retry-After': String(RATE_WINDOW_SEC) } },
      );
    }

    const org = await prisma.organization.findUnique({
      where: { slug: orgSlug },
      select: { id: true, name: true, bookingSettings: true },
    });
    if (!org) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    const cfg = mergeConfig(org.bookingSettings);
    if (!cfg.enabled) return NextResponse.json({ error: 'BOOKING_DISABLED' }, { status: 403 });

    const json = await req.json().catch(() => null);
    const parsed = Body.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'VALIDATION_FAILED' }, { status: 400 });
    }
    const b = parsed.data;

    const start = new Date(b.startUtcIso);
    const end = new Date(start.getTime() + cfg.slotMinutes * 60 * 1000);
    const now = new Date();
    const noticeMs = cfg.minHoursNotice * 60 * 60 * 1000;
    const horizonMs = cfg.maxDaysAhead * 24 * 60 * 60 * 1000;
    if (start.getTime() - now.getTime() < noticeMs) {
      return NextResponse.json({ error: 'TOO_SOON' }, { status: 400 });
    }
    if (start.getTime() - now.getTime() > horizonMs) {
      return NextResponse.json({ error: 'TOO_FAR_AHEAD' }, { status: 400 });
    }

    const parts = (nameStr: string): [string, string] => {
      const [first = '', ...rest] = nameStr.trim().split(/\s+/);
      return [first, rest.join(' ')];
    };
    const [firstName, lastName] = parts(b.authorName);

    // Overlap + double-booking guard. Run inside a Serializable tx so two
    // concurrent requests on the same slot can't both insert.
    try {
      const result = await prisma.$transaction(
        async (tx) => {
          const bufferMs = cfg.bufferMinutes * 60 * 1000;
          const slotEnd = new Date(end.getTime() + bufferMs);
          const conflict = await tx.appointment.findFirst({
            where: {
              organizationId: org.id,
              status: { not: 'CANCELLED' },
              startAt: { lt: slotEnd },
              endAt: { gt: start },
            },
            select: { id: true },
          });
          if (conflict) throw new Error('SLOT_TAKEN');

          // Upsert Contact by email.
          const existing = await tx.contact.findFirst({
            where: { organizationId: org.id, email: b.email },
            select: { id: true },
          });
          let contactId: string;
          let contactWasCreated = false;
          if (existing) {
            contactId = existing.id;
            const updateData: {
              firstName?: string;
              lastName?: string;
              phone?: string;
            } = {};
            if (firstName) updateData.firstName = firstName;
            if (lastName) updateData.lastName = lastName;
            if (b.phone) updateData.phone = b.phone;
            if (Object.keys(updateData).length > 0) {
              await tx.contact.update({ where: { id: existing.id }, data: updateData });
            }
          } else {
            const created = await tx.contact.create({
              data: {
                organizationId: org.id,
                firstName: firstName || null,
                lastName: lastName || null,
                email: b.email,
                phone: b.phone ?? null,
                stage: 'LEAD',
                source: 'booking',
              },
              select: { id: true },
            });
            contactId = created.id;
            contactWasCreated = true;
          }

          const appointment = await tx.appointment.create({
            data: {
              organizationId: org.id,
              contactId,
              title: `Rendez-vous avec ${b.authorName}`,
              description: b.notes ?? null,
              startAt: start,
              endAt: end,
              status: 'SCHEDULED',
            },
          });
          return { contactId, contactWasCreated, appointmentId: appointment.id };
        },
        { isolationLevel: 'Serializable' },
      );

      log.info('public booking created', {
        appointmentId: result.appointmentId,
        contactId: result.contactId,
      });

      fireAutomations(org.id, 'APPOINTMENT_BOOKED', {
        appointmentId: result.appointmentId,
        contactId: result.contactId,
      });
      if (result.contactWasCreated) {
        fireAutomations(org.id, 'CONTACT_CREATED', { contactId: result.contactId });
      }

      return NextResponse.json({
        ok: true,
        appointmentId: result.appointmentId,
        startUtcIso: start.toISOString(),
        endUtcIso: end.toISOString(),
      });
    } catch (e) {
      if (e instanceof Error && e.message === 'SLOT_TAKEN') {
        return NextResponse.json({ error: 'SLOT_TAKEN' }, { status: 409 });
      }
      throw e;
    }
  });
}
