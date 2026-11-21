import { setRequestLocale } from 'next-intl/server';
import { prisma } from '@/lib/server/prisma';
import { BookingWidgetClient } from '@/app/[locale]/widget/bookings/[slug]/BookingWidgetClient';

export default async function RescheduleAppointmentPage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { locale, token } = await params;
  setRequestLocale(locale);

  const appointment = await prisma.appointment.findFirst({
    where: { rescheduleToken: token },
    include: {
      calendar: { select: { id: true, slug: true, isActive: true } },
    },
  });

  if (!appointment || !appointment.calendar || !appointment.calendar.isActive) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-ink-50">
        <div className="card max-w-md w-full p-8 text-center space-y-3">
          <h1 className="text-lg font-bold text-ink-900">Rendez-vous introuvable</h1>
          <p className="text-xs text-ink-500">
            Le lien de reprogrammation est invalide ou le rendez-vous n&apos;existe plus.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="bg-amber-500/10 border-b border-amber-500/20 py-2.5 px-4 text-center text-xs font-semibold text-amber-900">
        Reprogrammation : Choisissez votre nouveau créneau ci-dessous pour déplacer votre
        rendez-vous.
      </div>
      <BookingWidgetClient slug={appointment.calendar.slug} oneTimeToken={null} />
    </div>
  );
}
