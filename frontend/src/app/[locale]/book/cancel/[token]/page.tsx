import { setRequestLocale } from 'next-intl/server';
import { prisma } from '@/lib/server/prisma';
import { CancelAppointmentClient } from './CancelAppointmentClient';

export default async function CancelAppointmentPage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { locale, token } = await params;
  setRequestLocale(locale);

  const appointment = await prisma.appointment.findFirst({
    where: { cancelToken: token },
    select: {
      id: true,
      title: true,
      startAt: true,
      timezone: true,
      status: true,
      calendar: { select: { name: true, slug: true } },
    },
  });

  if (!appointment) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-ink-50">
        <div className="card max-w-md w-full p-8 text-center space-y-3">
          <h1 className="text-lg font-bold text-ink-900">Rendez-vous introuvable</h1>
          <p className="text-xs text-ink-500">
            Le lien d&apos;annulation est invalide ou le rendez-vous n&apos;existe plus.
          </p>
        </div>
      </div>
    );
  }

  return (
    <CancelAppointmentClient
      token={token}
      title={appointment.title}
      calendarName={appointment.calendar?.name || 'Calendrier Syncrolum'}
      calendarSlug={appointment.calendar?.slug || ''}
      startAtIso={appointment.startAt.toISOString()}
      timezone={appointment.timezone}
      isAlreadyCancelled={appointment.status === 'CANCELLED'}
    />
  );
}
