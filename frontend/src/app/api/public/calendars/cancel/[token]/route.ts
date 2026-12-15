export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { dispatchAppointmentNotification } from '@/lib/syncrolum/calendars/appointment-notifier';

const CancelSchema = z.object({
  reason: z.string().max(1000).optional().nullable(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> },
): Promise<Response> {
  const { token } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = CancelSchema.safeParse(body);

  const appointment = await prisma.appointment.findUnique({
    where: { cancelToken: token },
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
    return NextResponse.json({
      ok: true,
      message: 'Ce rendez-vous est déjà annulé.',
    });
  }

  const now = new Date();
  const noticeHours = appointment.calendar?.cancelNoticeHours ?? 4;
  const deadline = new Date(new Date(appointment.startAt).getTime() - noticeHours * 3600 * 1000);

  if (now >= deadline) {
    return NextResponse.json(
      {
        error: 'TOO_LATE_TO_CANCEL',
        message: `Le délai de préavis pour annuler (${noticeHours} heures) est dépassé.`,
      },
      { status: 403 },
    );
  }

  const updated = await prisma.appointment.update({
    where: { id: appointment.id },
    data: {
      status: 'CANCELLED',
      ...(parsed.success && parsed.data.reason
        ? { cancellationReason: parsed.data.reason }
        : { cancellationReason: null }),
    },
    include: {
      calendar: true,
      contact: true,
      // Jamais l'utilisateur complet (hash du mot de passe, PIN...).
      assignedUser: { select: { id: true, name: true, email: true } },
    },
  });

  void dispatchAppointmentNotification('CANCELLED', updated).catch(() => {});

  return NextResponse.json({
    ok: true,
    message: 'Votre rendez-vous a bien été annulé.',
    appointment: {
      id: updated.id,
      title: updated.title,
      status: updated.status,
    },
  });
}
