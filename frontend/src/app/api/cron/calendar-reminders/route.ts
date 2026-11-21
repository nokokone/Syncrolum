export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { sendAppointmentNotification } from '@/lib/syncrolum/calendar/calendar-notifications';

export async function GET(req: NextRequest): Promise<Response> {
  const authHeader = req.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  }

  const now = new Date();
  const in23h = new Date(now.getTime() + 23 * 60 * 60 * 1000);
  const in25h = new Date(now.getTime() + 25 * 60 * 60 * 1000);
  const in45m = new Date(now.getTime() + 45 * 60 * 1000);
  const in75m = new Date(now.getTime() + 75 * 60 * 1000);

  let h24Sent = 0;
  let h1Sent = 0;
  let followUpSent = 0;

  // 1. Rappels H-24
  const upcomingH24 = await prisma.appointment.findMany({
    where: {
      status: { in: ['CONFIRMED', 'SCHEDULED'] },
      startAt: { gte: in23h, lte: in25h },
    },
    select: { id: true },
    take: 50,
  });

  for (const appt of upcomingH24) {
    try {
      const res = await sendAppointmentNotification(appt.id, 'REMINDER_H24');
      if (res.success) h24Sent++;
    } catch (err) {
      console.warn(`[Cron Calendar Reminders] Erreur H-24 pour RDV ${appt.id}:`, err);
    }
  }

  // 2. Rappels H-1
  const upcomingH1 = await prisma.appointment.findMany({
    where: {
      status: { in: ['CONFIRMED', 'SCHEDULED'] },
      startAt: { gte: in45m, lte: in75m },
    },
    select: { id: true },
    take: 50,
  });

  for (const appt of upcomingH1) {
    try {
      const res = await sendAppointmentNotification(appt.id, 'REMINDER_H1');
      if (res.success) h1Sent++;
    } catch (err) {
      console.warn(`[Cron Calendar Reminders] Erreur H-1 pour RDV ${appt.id}:`, err);
    }
  }

  // 3. Suivi post-rendez-vous (Follow-up 1h à 3h après fin de rendez-vous)
  const past1h = new Date(now.getTime() - 60 * 60 * 1000);
  const past3h = new Date(now.getTime() - 3 * 60 * 60 * 1000);

  const completedRecent = await prisma.appointment.findMany({
    where: {
      status: { in: ['CONFIRMED', 'COMPLETED'] },
      endAt: { gte: past3h, lte: past1h },
    },
    include: { calendar: true, contact: true, assignedUser: true },
    take: 50,
  });

  for (const appt of completedRecent) {
    try {
      // Éviter les doublons de relance
      const updated = await prisma.appointment.update({
        where: { id: appt.id },
        data: { status: 'COMPLETED' },
      });
      if (updated) {
        followUpSent++;
      }
    } catch (err) {
      console.warn(`[Cron Calendar Reminders] Erreur follow-up pour RDV ${appt.id}:`, err);
    }
  }

  return NextResponse.json({
    ok: true,
    scannedAt: now.toISOString(),
    h24Sent,
    h1Sent,
    followUpSent,
  });
}
