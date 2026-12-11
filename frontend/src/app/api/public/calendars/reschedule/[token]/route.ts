export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { dispatchAppointmentNotification } from '@/lib/syncrolum/calendars/appointment-notifier';

const RescheduleSchema = z.object({
  startAt: z.string().datetime(),
  durationMinutes: z.number().int().min(5).max(480).optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> },
): Promise<Response> {
  const { token } = await params;
  const appointment = await prisma.appointment.findUnique({
    where: { rescheduleToken: token },
    include: {
      calendar: true,
      contact: true,
    },
  });

  if (!appointment) {
    return NextResponse.json({ error: 'TOKEN_INVALID' }, { status: 404 });
  }

  const now = new Date();
  const noticeHours = appointment.calendar?.rescheduleNoticeHours ?? 4;
  const deadline = new Date(new Date(appointment.startAt).getTime() - noticeHours * 3600 * 1000);

  const canReschedule = now < deadline && appointment.status !== 'CANCELLED';

  return NextResponse.json({
    ok: true,
    appointment: {
      id: appointment.id,
      title: appointment.title,
      startAt: appointment.startAt,
      endAt: appointment.endAt,
      timezone: appointment.timezone,
      status: appointment.status,
      contactName: appointment.contact
        ? `${appointment.contact.firstName || ''} ${appointment.contact.lastName || ''}`.trim()
        : '',
      calendar: appointment.calendar
        ? {
            id: appointment.calendar.id,
            name: appointment.calendar.name,
            color: appointment.calendar.color,
            rescheduleNoticeHours: noticeHours,
          }
        : null,
    },
    canReschedule,
    deadline: deadline.toISOString(),
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> },
): Promise<Response> {
  const { token } = await params;
  const body = await req.json().catch(() => null);
  const parsed = RescheduleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_FAILED', details: parsed.error.issues },
      { status: 400 },
    );
  }

  const appointment = await prisma.appointment.findUnique({
    where: { rescheduleToken: token },
    include: {
      calendar: true,
      contact: true,
      // Jamais l'utilisateur complet (hash du mot de passe, PIN...).
      assignedUser: { select: { id: true, name: true, email: true } },
    },
  });

  if (!appointment) {
    return NextResponse.json({ error: 'TOKEN_INVALID' }, { status: 404 });
  }

  if (appointment.status === 'CANCELLED') {
    return NextResponse.json({ error: 'APPOINTMENT_ALREADY_CANCELLED' }, { status: 400 });
  }

  const now = new Date();
  const noticeHours = appointment.calendar?.rescheduleNoticeHours ?? 4;
  const deadline = new Date(new Date(appointment.startAt).getTime() - noticeHours * 3600 * 1000);

  if (now >= deadline) {
    return NextResponse.json(
      {
        error: 'TOO_LATE_TO_RESCHEDULE',
        message: `Le délai de préavis pour reprogrammer (${noticeHours} heures) est dépassé.`,
      },
      { status: 403 },
    );
  }

  const newStart = new Date(parsed.data.startAt);
  const duration =
    parsed.data.durationMinutes ??
    (Math.round(
      (new Date(appointment.endAt).getTime() - new Date(appointment.startAt).getTime()) /
        (60 * 1000),
    ) ||
      30);
  const newEnd = new Date(newStart.getTime() + duration * 60 * 1000);

  // Vérifier les collisions sur le nouveau créneau
  if (appointment.calendarId) {
    const collisions = await prisma.appointment.count({
      where: {
        calendarId: appointment.calendarId,
        id: { not: appointment.id },
        status: { notIn: ['CANCELLED', 'NOSHOW'] },
        startAt: { lt: newEnd },
        endAt: { gt: newStart },
      },
    });

    if (collisions >= (appointment.calendar?.maxBookingsPerSlot || 1)) {
      return NextResponse.json(
        { error: 'SLOT_COLLISION', message: 'Ce nouveau créneau n’est plus disponible.' },
        { status: 409 },
      );
    }
  }

  const updated = await prisma.appointment.update({
    where: { id: appointment.id },
    data: {
      startAt: newStart,
      endAt: newEnd,
      status: 'CONFIRMED',
    },
    include: {
      calendar: true,
      contact: true,
      // Jamais l'utilisateur complet (hash du mot de passe, PIN...).
      assignedUser: { select: { id: true, name: true, email: true } },
    },
  });

  void dispatchAppointmentNotification('RESCHEDULED', updated).catch(() => {});

  // Route publique : on ne renvoie que ce dont la page de reprogrammation a besoin
  // (pas les réglages internes de l'agenda ni la fiche complète du contact).
  return NextResponse.json({
    ok: true,
    appointment: {
      id: updated.id,
      title: updated.title,
      startAt: updated.startAt,
      endAt: updated.endAt,
      timezone: updated.timezone,
      status: updated.status,
    },
    message: 'Rendez-vous reprogrammé avec succès.',
  });
}
