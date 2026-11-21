export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { sendAppointmentNotification } from '@/lib/syncrolum/calendar/calendar-notifications';

const SelfServiceActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('CANCEL'),
    token: z.string().min(10),
    reason: z.string().max(500).optional(),
  }),
  z.object({
    action: z.literal('RESCHEDULE'),
    token: z.string().min(10),
    newDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    newStartTime: z.string(),
    newEndTime: z.string(),
  }),
]);

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const body = await req.json().catch(() => null);
    const parsed = SelfServiceActionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'VALIDATION_FAILED', details: parsed.error.issues },
        { status: 400 },
      );
    }

    const d = parsed.data;

    if (d.action === 'CANCEL') {
      const appointment = await prisma.appointment.findFirst({
        where: { cancelToken: d.token },
      });

      if (!appointment) {
        return NextResponse.json({ error: 'APPOINTMENT_NOT_FOUND' }, { status: 404 });
      }

      if (appointment.status === 'CANCELLED') {
        return NextResponse.json({ ok: true, message: 'Rendez-vous déjà annulé.' });
      }

      await prisma.appointment.update({
        where: { id: appointment.id },
        data: {
          status: 'CANCELLED',
          notes: d.reason
            ? `${appointment.notes || ''}\n[Annulé par le client : ${d.reason}]`.trim()
            : appointment.notes,
        },
      });

      void sendAppointmentNotification(appointment.id, 'CANCELLATION');

      return NextResponse.json({ ok: true, message: 'Rendez-vous annulé avec succès.' });
    }

    if (d.action === 'RESCHEDULE') {
      const appointment = await prisma.appointment.findFirst({
        where: { rescheduleToken: d.token },
      });

      if (!appointment) {
        return NextResponse.json({ error: 'APPOINTMENT_NOT_FOUND' }, { status: 404 });
      }

      const newStartAt = new Date(`${d.newDate}T${d.newStartTime}:00.000Z`);
      const newEndAt = new Date(`${d.newDate}T${d.newEndTime}:00.000Z`);

      if (newEndAt <= newStartAt) {
        return NextResponse.json({ error: 'INVALID_SLOT' }, { status: 400 });
      }

      await prisma.appointment.update({
        where: { id: appointment.id },
        data: {
          startAt: newStartAt,
          endAt: newEndAt,
          status: 'SCHEDULED',
        },
      });

      void sendAppointmentNotification(appointment.id, 'RESCHEDULED');

      return NextResponse.json({
        ok: true,
        message: 'Rendez-vous reprogrammé avec succès.',
        newStartAt: newStartAt.toISOString(),
      });
    }

    return NextResponse.json({ error: 'UNKNOWN_ACTION' }, { status: 400 });
  });
}
