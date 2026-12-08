'use client';

import { useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Video,
  User,
  Plus,
} from 'lucide-react';
import { BrandButton } from '@/components/brand/BrandButton';

export interface AppointmentItem {
  id: string;
  title: string;
  description: string | null;
  startAt: string;
  endAt: string;
  status: string;
  location: string | null;
  meetingUrl: string | null;
  calendarId?: string | null;
  calendar?: {
    id: string;
    name: string;
    color: string;
  } | null;
  contact?: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
    phone: string | null;
  } | null;
}

interface AgendaViewProps {
  appointments: AppointmentItem[];
  onNewEvent: () => void;
  timezone?: string;
}

export function AgendaView({
  appointments,
  onNewEvent,
  timezone = 'Africa/Abidjan',
}: AgendaViewProps) {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());

  const now = new Date();
  const upcoming = appointments.filter((a) => new Date(a.endAt) >= now);
  const past = appointments.filter((a) => new Date(a.endAt) < now);

  // Génération du mois
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const goToToday = () => setCurrentDate(new Date());

  const monthName = currentDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  // Palette de couleurs sobre & harmonieuse pour les pilules d'événements
  const EVENT_COLORS = [
    'bg-[#0E1512] text-[#1FD67A]',
    'bg-[#1FD67A]/20 text-[#0B5D35] border border-[#1FD67A]/40',
    'bg-[#FAF8F4] text-[#0E1512] border border-[#E3DDD2]',
    'bg-[#0B5D35] text-white',
    'bg-[#F4F1EA] text-[#0E1512] border border-[#E3DDD2]',
  ];

  const getEventColor = (index: number, calColor?: string) => {
    if (calColor && calColor.startsWith('#')) {
      return '';
    }
    return EVENT_COLORS[index % EVENT_COLORS.length];
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Panneau gauche : Upcoming Events & Past Events */}
      <div className="lg:col-span-4 space-y-6">
        <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0E1512] flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-[#0B5D35]" /> Upcoming Events ({upcoming.length}
              )
            </h3>
            <BrandButton
              variant="secondary"
              size="sm"
              onClick={onNewEvent}
              className="text-xs flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" /> <span>Événement</span>
            </BrandButton>
          </div>

          {upcoming.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#6E7A74] bg-[#FAF8F4] rounded-xl border border-[#E3DDD2]/60">
              No upcoming events found.
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {upcoming.map((appt) => {
                const sDate = new Date(appt.startAt);
                const dayNum = sDate.getDate();
                const monthStr = sDate.toLocaleDateString('en-US', { month: 'short' });
                const timeStr = `${sDate.toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true,
                })} - ${new Date(appt.endAt).toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true,
                })}, ${sDate.toLocaleDateString('en-US')}`;

                return (
                  <div
                    key={appt.id}
                    className="p-3 rounded-xl border border-[#E3DDD2] bg-white hover:border-[#0E1512]/40 hover:shadow-2xs transition flex items-start gap-3"
                  >
                    {/* Badge date GHL style (jour en grand + mois en petit) */}
                    <div className="h-11 w-11 rounded-lg bg-[#FAF8F4] text-[#0E1512] flex flex-col items-center justify-center shrink-0 border border-[#E3DDD2]">
                      <span className="text-sm font-black leading-none">{dayNum}</span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6E7A74] leading-none mt-0.5">
                        {monthStr}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-bold text-[#0E1512] truncate">{appt.title}</h4>
                      <p className="text-[11px] text-[#6E7A74] truncate mt-0.5">{timeStr}</p>
                      {appt.contact && (
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-[#4A5550]">
                          <User className="h-2.5 w-2.5 text-[#6E7A74]" />
                          {appt.contact.firstName} {appt.contact.lastName}
                        </p>
                      )}
                      {appt.meetingUrl && (
                        <div className="mt-2 pt-1.5 border-t border-[#E3DDD2]/60 flex items-center justify-between">
                          <a
                            href={appt.meetingUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0E1512] hover:text-[#0B5D35] hover:underline"
                          >
                            <Video className="h-3 w-3" /> Join meeting
                          </a>
                          <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#1FD67A]/15 text-[#0B5D35] border border-[#1FD67A]/30">
                            {appt.status}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Historique Passé (Past Events - GHL style) */}
        {past.length > 0 && (
          <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E7A74] mb-3">
              Past Events ({past.length})
            </h3>
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {past.slice(0, 6).map((appt) => {
                const sDate = new Date(appt.startAt);
                const dayNum = sDate.getDate();
                const monthStr = sDate.toLocaleDateString('en-US', { month: 'short' });
                const timeStr = `${sDate.toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true,
                })}, ${sDate.toLocaleDateString('en-US')}`;

                return (
                  <div
                    key={appt.id}
                    className="p-2.5 rounded-lg border border-[#E3DDD2] bg-[#FAF8F4]/50 flex items-start gap-2.5 text-xs"
                  >
                    <div className="h-9 w-9 rounded bg-white text-[#0E1512] flex flex-col items-center justify-center shrink-0 border border-[#E3DDD2]">
                      <span className="text-xs font-bold leading-none">{dayNum}</span>
                      <span className="text-[9px] uppercase tracking-wider text-[#6E7A74] leading-none">
                        {monthStr}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[#0E1512] truncate">{appt.title}</p>
                      <p className="text-[10px] text-[#6E7A74] truncate">{timeStr}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Vue Calendrier Grille Principale */}
      <div className="lg:col-span-8 bg-white border border-[#E3DDD2] rounded-[16px] p-6 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] flex flex-col justify-between">
        {/* En-tête de la grille */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E3DDD2]">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#0E1512]">{monthName}</h2>
            <p className="text-xs text-[#6E7A74] mt-0.5">{timezone}</p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] p-1">
              <button
                type="button"
                onClick={prevMonth}
                className="p-1 rounded-lg text-[#6E7A74] hover:bg-white hover:text-[#0E1512] transition"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goToToday}
                className="px-2.5 py-1 text-xs font-semibold text-[#0E1512] hover:bg-white rounded-lg transition"
              >
                Today
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="p-1 rounded-lg text-[#6E7A74] hover:bg-white hover:text-[#0E1512] transition"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <BrandButton
              variant="primary"
              size="sm"
              onClick={onNewEvent}
              className="flex items-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" /> <span>Événement</span>
            </BrandButton>
          </div>
        </div>

        {/* Noms des jours (SUN, MON, TUE, WED, THU, FRI, SAT) */}
        <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold uppercase tracking-wider text-[#6E7A74] py-3">
          <span>SUN</span>
          <span>MON</span>
          <span>TUE</span>
          <span>WED</span>
          <span>THU</span>
          <span>FRI</span>
          <span>SAT</span>
        </div>

        {/* Grille des jours */}
        <div className="grid grid-cols-7 gap-2 flex-1">
          {Array.from({ length: firstDayIndex }).map((_, i) => (
            <div
              key={`empty-cell-${i}`}
              className="min-h-24 rounded-xl bg-[#FAF8F4]/50 border border-transparent"
            />
          ))}

          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const cellDate = new Date(year, month, dayNum);
            const dateStr = cellDate.toISOString().slice(0, 10);
            const isToday =
              now.getDate() === dayNum && now.getMonth() === month && now.getFullYear() === year;

            // Trouver les rendez-vous pour ce jour
            const dayAppts = appointments.filter((a) => {
              const aDate = new Date(a.startAt).toISOString().slice(0, 10);
              return aDate === dateStr;
            });

            return (
              <div
                key={`day-${dayNum}`}
                className={`min-h-24 p-2 rounded-xl border transition flex flex-col justify-between ${
                  isToday
                    ? 'border-[#0E1512] bg-[#FAF8F4] shadow-xs'
                    : 'border-[#E3DDD2] hover:border-[#0E1512]/40 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold h-6 w-6 rounded-full flex items-center justify-center ${
                      isToday ? 'bg-[#0E1512] text-[#1FD67A]' : 'text-[#0E1512]'
                    }`}
                  >
                    {dayNum}
                  </span>
                  {dayAppts.length > 0 && (
                    <span className="text-[10px] font-semibold text-[#0B5D35] bg-[#1FD67A]/20 px-1.5 py-0.5 rounded-full">
                      {dayAppts.length}
                    </span>
                  )}
                </div>

                <div className="mt-1 space-y-1 overflow-y-auto max-h-16">
                  {dayAppts.slice(0, 2).map((a, apptIdx) => {
                    const timeLabel = new Date(a.startAt).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true,
                    });
                    const colorClass = getEventColor(apptIdx, a.calendar?.color);

                    return (
                      <div
                        key={a.id}
                        style={
                          a.calendar?.color?.startsWith('#')
                            ? { backgroundColor: a.calendar.color, color: '#fff' }
                            : undefined
                        }
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold truncate shadow-2xs transition ${colorClass}`}
                      >
                        {timeLabel.toLowerCase()} {a.title}
                      </div>
                    );
                  })}
                  {dayAppts.length > 2 && (
                    <span className="text-[9px] font-semibold text-[#6E7A74] block text-right">
                      +{dayAppts.length - 2} more
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
