import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Calendar as CalendarIcon, Clock, ArrowRight, ShieldCheck } from 'lucide-react';
import { prisma } from '@/lib/server/prisma';

export const dynamic = 'force-dynamic';

interface GroupBookingPageProps {
  params: Promise<{
    locale: string;
    orgSlug: string;
    groupSlug: string;
  }>;
}

export default async function GroupBookingPage({ params }: GroupBookingPageProps) {
  const { locale, orgSlug, groupSlug } = await params;

  const org = await prisma.organization.findUnique({
    where: { slug: orgSlug },
    select: { id: true, name: true, slug: true },
  });

  if (!org) notFound();

  const group = await prisma.calendarGroup.findFirst({
    where: {
      organizationId: org.id,
      slug: groupSlug,
    },
    include: {
      calendars: {
        where: { isActive: true, status: 'ACTIVE' },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!group) notFound();

  const isNeo = group.template !== 'CLASSIC';

  return (
    <div className="min-h-screen bg-ink-50/50 py-12 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* En-tête Organisation & Groupe */}
        <div className="text-center space-y-3">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink-900 tracking-tight">
            {group.name}
          </h1>
          {group.description && (
            <p className="text-sm text-ink-600 max-w-xl mx-auto leading-relaxed">
              {group.description}
            </p>
          )}
          <div className="flex items-center justify-center gap-2 text-xs font-semibold text-ink-500">
            <span>{org.name}</span>
            <span>•</span>
            <span className="flex items-center gap-1 text-emerald-600">
              <ShieldCheck className="h-3.5 w-3.5" /> Réservation sécurisée
            </span>
          </div>
        </div>

        {/* Liste des calendriers selon Template NEO ou CLASSIC */}
        {group.calendars.length === 0 ? (
          <div className="card p-12 text-center text-ink-500 max-w-md mx-auto">
            <CalendarIcon className="mx-auto h-10 w-10 text-ink-300 mb-2" />
            <p className="font-bold text-ink-800">Aucun calendrier disponible</p>
            <p className="text-xs text-ink-500 mt-1">
              Les créneaux de ce groupe ne sont pas encore ouverts.
            </p>
          </div>
        ) : isNeo ? (
          /* Style NEO : Grille de cartes modernes */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {group.calendars.map((cal) => (
              <div
                key={cal.id}
                className="card p-6 flex flex-col justify-between hover:border-brand-300 hover:shadow-md transition-all duration-200"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: cal.color || cal.colorHex || '#2563EB' }}
                    />
                    {cal.paymentRequired && cal.totalPriceCents > 0 && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                        {cal.totalPriceCents.toLocaleString('fr-FR')} {cal.currency || 'XOF'}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-ink-900 line-clamp-1">{cal.name}</h3>
                  {cal.description && (
                    <p className="text-xs text-ink-600 line-clamp-2 leading-relaxed">
                      {cal.description}
                    </p>
                  )}
                  <div className="flex items-center gap-1.5 text-xs font-medium text-ink-500">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{cal.meetingIntervalMinutes || 30} minutes</span>
                  </div>
                </div>

                <div className="pt-5 mt-4 border-t border-ink-100 flex items-center justify-end">
                  <Link
                    href={`/${locale}/book/${org.slug}/${cal.slug}`}
                    className="btn btn-primary text-xs py-2 px-4 flex items-center gap-1.5 font-semibold w-full sm:w-auto justify-center"
                  >
                    <span>Choisir un créneau</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Style CLASSIC : Liste compacte épurée */
          <div className="card divide-y divide-ink-100 overflow-hidden">
            {group.calendars.map((cal) => (
              <div
                key={cal.id}
                className="p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-ink-50/50 transition"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: cal.color || cal.colorHex || '#2563EB' }}
                    />
                    <h3 className="text-sm font-bold text-ink-900">{cal.name}</h3>
                    {cal.paymentRequired && cal.totalPriceCents > 0 && (
                      <span className="text-xs font-bold text-emerald-600 ml-2">
                        {cal.totalPriceCents.toLocaleString('fr-FR')} {cal.currency || 'XOF'}
                      </span>
                    )}
                  </div>
                  {cal.description && (
                    <p className="text-xs text-ink-500 max-w-lg">{cal.description}</p>
                  )}
                  <p className="text-[11px] text-ink-400">
                    Durée : {cal.meetingIntervalMinutes || 30} min
                  </p>
                </div>

                <Link
                  href={`/${locale}/book/${org.slug}/${cal.slug}`}
                  className="btn btn-secondary text-xs py-1.5 px-4 font-semibold shrink-0"
                >
                  Réserver
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
