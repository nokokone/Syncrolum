// GET  /api/syncrolum/appointments — list upcoming + past
// POST /api/syncrolum/appointments — create
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { Prisma } from '@prisma/client';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../_helpers';

const CreateBody = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional().nullable(),
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  contactId: z.string().optional().nullable(),
  calendarId: z.string().optional().nullable(),
  staffMemberId: z.string().optional().nullable(),
  roomId: z.string().optional().nullable(),
  equipmentId: z.string().optional().nullable(),
  location: z.string().max(300).optional().nullable(),
  meetingUrl: z.string().url().optional().nullable(),
  status: z.enum(['CONFIRMED', 'SCHEDULED', 'CANCELLED', 'SHOWED', 'NO_SHOW']).default('SCHEDULED'),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const calendarId = searchParams.get('calendarId');
    const startAfter = searchParams.get('startAfter');
    const endBefore = searchParams.get('endBefore');

    const where: Prisma.AppointmentWhereInput = { organizationId: auth.organizationId };
    if (calendarId) where.calendarId = calendarId;
    if (startAfter || endBefore) {
      where.startAt = {};
      if (startAfter) (where.startAt as Prisma.DateTimeFilter).gte = new Date(startAfter);
      if (endBefore) (where.startAt as Prisma.DateTimeFilter).lte = new Date(endBefore);
    }

    const items = await prisma.appointment.findMany({
      where,
      orderBy: { startAt: 'asc' },
      take: 500,
      include: {
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            company: true,
            email: true,
            phone: true,
          },
        },
        calendar: { select: { id: true, name: true, color: true } },
      },
    });
    return NextResponse.json({ items });
  });
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;
    const json = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(json);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);
    const d = parsed.data;
    if (new Date(d.endAt) <= new Date(d.startAt)) return jsonError('INVALID_RANGE', 400);

    if (d.contactId) {
      const contact = await prisma.contact.findFirst({
        where: { id: d.contactId, organizationId: auth.organizationId },
        select: { id: true },
      });
      if (!contact) return jsonError('INVALID_CONTACT', 400);
    }

    const appt = await prisma.appointment.create({
      data: {
        organizationId: auth.organizationId,
        calendarId: d.calendarId ?? null,
        staffMemberId: d.staffMemberId ?? null,
        roomId: d.roomId ?? null,
        equipmentId: d.equipmentId ?? null,
        title: d.title,
        description: d.description ?? null,
        startAt: new Date(d.startAt),
        endAt: new Date(d.endAt),
        status: d.status,
        contactId: d.contactId ?? null,
        location: d.location ?? null,
        meetingUrl: d.meetingUrl ?? null,
        assignedToUserId: auth.userId,
      },
      include: {
        contact: { select: { id: true, firstName: true, lastName: true, email: true } },
        calendar: { select: { id: true, name: true, color: true } },
      },
    });
    return NextResponse.json({ ok: true, appointment: appt }, { status: 201 });
  });
}
