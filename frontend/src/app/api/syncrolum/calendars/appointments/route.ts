export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import crypto from 'crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../_helpers';
import { findForeignRef, foreignRefMessage } from '@/lib/server/tenant/ownership';

// Ne jamais renvoyer l'utilisateur complet (hash du mot de passe, PIN de retrait...).
const SAFE_ASSIGNED_USER = { select: { id: true, name: true, email: true } } as const;
import { dispatchAppointmentNotification } from '@/lib/syncrolum/calendars/appointment-notifier';

const CreateAppointmentSchema = z.object({
  calendarId: z.string().optional().nullable(),
  contactId: z.string().optional().nullable(),
  assignedUserId: z.string().optional().nullable(),
  title: z.string().trim().min(1).max(255),
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  timezone: z.string().default('Africa/Abidjan'),
  locationUrl: z.string().url().optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
  status: z
    .enum(['UNCONFIRMED', 'CONFIRMED', 'CANCELLED', 'NOSHOW', 'COMPLETED', 'SCHEDULED'])
    .default('CONFIRMED'),
});

const UpdateAppointmentSchema = z.object({
  id: z.string(),
  status: z
    .enum(['UNCONFIRMED', 'CONFIRMED', 'CANCELLED', 'NOSHOW', 'COMPLETED', 'SCHEDULED'])
    .optional(),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().optional(),
  notes: z.string().max(5000).optional().nullable(),
  locationUrl: z.string().url().optional().nullable(),
  assignedUserId: z.string().optional().nullable(),
});

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(req.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const calendarId = searchParams.get('calendarId');
    const status = searchParams.get('status');

    const where: Prisma.AppointmentWhereInput = {
      organizationId: auth.organizationId,
    };

    if (calendarId) where.calendarId = calendarId;
    if (status) where.status = status;

    if (from || to) {
      where.startAt = {};
      if (from) where.startAt.gte = new Date(from);
      if (to) where.startAt.lte = new Date(to);
    }

    const items = await prisma.appointment.findMany({
      where,
      include: {
        calendar: { select: { id: true, name: true, color: true, slug: true } },
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        assignedUser: { select: { id: true, name: true, email: true } },
      },
      orderBy: { startAt: 'asc' },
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
    const parsed = CreateAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;

    // Isolation : agenda, contact et utilisateur assigné doivent appartenir à l'organisation.
    const foreign = await findForeignRef(auth.organizationId, {
      calendarId: d.calendarId,
      contactId: d.contactId,
      userId: d.assignedUserId,
    });
    if (foreign) return jsonError('INVALID_REFERENCE', 400, foreignRefMessage(foreign));

    const rescheduleToken = crypto.randomBytes(24).toString('base64url');
    const cancelToken = crypto.randomBytes(24).toString('base64url');

    const appointment = await prisma.appointment.create({
      data: {
        organizationId: auth.organizationId,
        calendarId: d.calendarId ?? null,
        contactId: d.contactId ?? null,
        assignedUserId: d.assignedUserId ?? auth.userId,
        assignedToUserId: d.assignedUserId ?? auth.userId,
        title: d.title,
        startAt: new Date(d.startAt),
        endAt: new Date(d.endAt),
        timezone: d.timezone,
        locationUrl: d.locationUrl ?? null,
        notes: d.notes ?? null,
        status: d.status,
        rescheduleToken,
        cancelToken,
      },
      include: {
        calendar: true,
        contact: true,
        assignedUser: SAFE_ASSIGNED_USER,
      },
    });

    if (d.status === 'CONFIRMED') {
      void dispatchAppointmentNotification('BOOKED_CONFIRMED', appointment).catch(() => {});
    }

    return NextResponse.json({ ok: true, appointment }, { status: 201 });
  });
}

export async function PATCH(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = UpdateAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const existing = await prisma.appointment.findFirst({
      where: { id: d.id, organizationId: auth.organizationId },
      include: { calendar: true, contact: true, assignedUser: SAFE_ASSIGNED_USER },
    });

    if (!existing) return jsonError('APPOINTMENT_NOT_FOUND', 404);

    if (d.assignedUserId) {
      const foreign = await findForeignRef(auth.organizationId, { userId: d.assignedUserId });
      if (foreign) return jsonError('INVALID_REFERENCE', 400, foreignRefMessage(foreign));
    }

    const updated = await prisma.appointment.update({
      where: { id: existing.id },
      data: {
        status: d.status ?? existing.status,
        startAt: d.startAt ? new Date(d.startAt) : existing.startAt,
        endAt: d.endAt ? new Date(d.endAt) : existing.endAt,
        notes: d.notes !== undefined ? d.notes : existing.notes,
        locationUrl: d.locationUrl !== undefined ? d.locationUrl : existing.locationUrl,
        assignedUserId: d.assignedUserId !== undefined ? d.assignedUserId : existing.assignedUserId,
      },
      include: { calendar: true, contact: true, assignedUser: SAFE_ASSIGNED_USER },
    });

    // Notifications automatiques selon changement de statut
    if (d.status && d.status !== existing.status) {
      if (d.status === 'CANCELLED') {
        void dispatchAppointmentNotification('CANCELLED', updated).catch(() => {});
      } else if (d.status === 'CONFIRMED') {
        void dispatchAppointmentNotification('BOOKED_CONFIRMED', updated).catch(() => {});
      }
    }

    return NextResponse.json({ ok: true, appointment: updated });
  });
}
