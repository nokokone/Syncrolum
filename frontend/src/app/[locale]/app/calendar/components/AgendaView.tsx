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

  const monthName = currentDate.toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Panneau gauche : Événements à venir et passés */}
      <div className="lg:col-span-4 space-y-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-ink-700 flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-brand-600" />À venir ({upcoming.length})
            </h3>
            <button
              type="button"
              onClick={onNewEvent}
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" /> + Rendez-vous
            </button>
          </div>

          {upcoming.length === 0 ? (
            <div className="p-6 text-center text-xs text-ink-400 bg-ink-50/50 rounded-xl">
              Aucun rendez-vous à venir.
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {upcoming.map((appt) => {
                const sDate = new Date(appt.startAt);
                return (
                  <div
                    key={appt.id}
                    className="p-3.5 rounded-xl border border-ink-100 bg-white hover:border-brand-200 hover:shadow-sm transition"
                  >
                    <div className="flex items-center justify-between text-xs text-ink-500 mb-1.5">
                      <span className="font-semibold text-brand-600">
                        {sDate.toLocaleDateString('fr-FR', {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                      <span>
                        {sDate.toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-ink-900 line-clamp-1">{appt.title}</h4>
                    {appt.contact && (
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-600">
                        <User className="h-3 w-3 text-ink-400" />
                        {appt.contact.firstName} {appt.contact.lastName}
                      </p>
                    )}
                    {appt.meetingUrl && (
                      <div className="mt-2.5 pt-2 border-t border-ink-50 flex items-center justify-between">
                        <a
                          href={appt.meetingUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 hover:underline"
                        >
                          <Video className="h-3 w-3" /> Rejoindre la visio
                        </a>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                          {appt.status}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Historique Passé */}
        {past.length > 0 && (
          <div className="card p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink-500 mb-3">
              Historique récent ({past.length})
            </h3>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {past.slice(0, 5).map((appt) => (
                <div
                  key={appt.id}
                  className="p-2.5 rounded-lg border border-ink-100 bg-ink-50/40 text-xs text-ink-600 flex items-center justify-between"
                >
                  <span className="font-medium line-clamp-1">{appt.title}</span>
                  <span className="text-[11px] text-ink-400 shrink-0 ml-2">
                    {new Date(appt.startAt).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Vue Calendrier Grille Principale */}
      <div className="lg:col-span-8 card p-6 flex flex-col justify-between">
        {/* En-tête de la grille */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-ink-100">
          <div>
            <h2 className="text-xl font-extrabold capitalize text-ink-900">{monthName}</h2>
            <p className="text-xs text-ink-500 mt-0.5">Fuseau : {timezone}</p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-xl border border-ink-200 bg-ink-50/50 p-1">
              <button
                type="button"
                onClick={prevMonth}
                className="p-1 rounded-lg text-ink-600 hover:bg-white hover:shadow-xs transition"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goToToday}
                className="px-2.5 py-1 text-xs font-semibold text-ink-700 hover:bg-white hover:shadow-xs rounded-lg transition"
              >
                Aujourd&apos;hui
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="p-1 rounded-lg text-ink-600 hover:bg-white hover:shadow-xs transition"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={onNewEvent}
              className="btn btn-primary text-xs py-1.5 px-3 flex items-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" /> + Événement
            </button>
          </div>
        </div>

        {/* Noms des jours */}
        <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold uppercase tracking-wider text-ink-400 py-3">
          <span>Dim</span>
          <span>Lun</span>
          <span>Mar</span>
          <span>Mer</span>
          <span>Jeu</span>
          <span>Ven</span>
          <span>Sam</span>
        </div>

        {/* Grille des jours */}
        <div className="grid grid-cols-7 gap-2 flex-1">
          {Array.from({ length: firstDayIndex }).map((_, i) => (
            <div
              key={`empty-cell-${i}`}
              className="min-h-24 rounded-xl bg-ink-50/20 border border-transparent"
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
                    ? 'border-brand-500 bg-brand-50/20 shadow-xs'
                    : 'border-ink-100 hover:border-ink-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold h-6 w-6 rounded-full flex items-center justify-center ${
                      isToday ? 'bg-brand-600 text-white' : 'text-ink-700'
                    }`}
                  >
                    {dayNum}
                  </span>
                  {dayAppts.length > 0 && (
                    <span className="text-[10px] font-semibold text-brand-600 bg-brand-50 px-1.5 py-0.5 rounded-full">
                      {dayAppts.length}
                    </span>
                  )}
                </div>

                <div className="mt-1 space-y-1 overflow-y-auto max-h-16">
                  {dayAppts.slice(0, 2).map((a) => (
                    <div
                      key={a.id}
                      className="px-1.5 py-0.5 rounded text-[10px] font-semibold truncate bg-blue-50 text-blue-700 border-l-2 border-blue-500"
                    >
                      {new Date(a.startAt).toLocaleTimeString('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      {a.title}
                    </div>
                  ))}
                  {dayAppts.length > 2 && (
                    <span className="text-[9px] font-semibold text-ink-400 block text-right">
                      +{dayAppts.length - 2} de plus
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
