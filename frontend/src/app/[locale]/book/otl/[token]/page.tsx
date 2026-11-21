import { setRequestLocale } from 'next-intl/server';
import { prisma } from '@/lib/server/prisma';
import { BookingWidgetClient } from '@/app/[locale]/widget/bookings/[slug]/BookingWidgetClient';

export default async function BookByOneTimeLinkPage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { locale, token } = await params;
  setRequestLocale(locale);

  const link = await prisma.calendarOneTimeLink.findUnique({
    where: { token },
    include: {
      calendar: {
        select: { id: true, slug: true, isActive: true },
      },
    },
  });

  if (!link || !link.calendar || !link.calendar.isActive) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-ink-50">
        <div className="card max-w-md w-full p-8 text-center space-y-3">
          <div className="h-12 w-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto text-xl font-bold">
            !
          </div>
          <h1 className="text-lg font-bold text-ink-900">Lien introuvable</h1>
          <p className="text-xs text-ink-500">
            Ce lien de réservation à usage unique est invalide ou a été révoqué.
          </p>
        </div>
      </div>
    );
  }

  if (link.usedAt) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-ink-50">
        <div className="card max-w-md w-full p-8 text-center space-y-3">
          <div className="h-12 w-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto text-xl font-bold">
            ⌛
          </div>
          <h1 className="text-lg font-bold text-ink-900">Lien expiré</h1>
          <p className="text-xs text-ink-500">
            Ce lien de réservation à usage unique a déjà été utilisé pour confirmer un rendez-vous.
          </p>
        </div>
      </div>
    );
  }

  return <BookingWidgetClient slug={link.calendar.slug} oneTimeToken={token} />;
}
