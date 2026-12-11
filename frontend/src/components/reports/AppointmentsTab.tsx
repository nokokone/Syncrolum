'use client';

import React from 'react';
import { CalendarCheck, CheckCircle2, UserCheck, XCircle, AlertCircle, Video } from 'lucide-react';

interface AppointmentsTabProps {
  data: any;
  loading?: boolean;
}

export function AppointmentsTab({ data, loading = false }: AppointmentsTabProps) {
  if (loading && !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
      </div>
    );
  }

  const totalBooked = data?.totalBooked || 0;
  const confirmed = data?.confirmed || 0;
  const showed = data?.showed || 0;
  const noShow = data?.noShow || 0;
  const cancelled = data?.cancelled || 0;
  const showRate = data?.showRate || 0;
  const byCalendar = data?.byCalendar || [];
  const appointmentList = data?.appointmentList || [];

  return (
    <div className="space-y-6 p-6">
      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Planifiés
            </p>
            <span className="rounded-lg bg-teal-50 p-2 text-teal-700">
              <CalendarCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{totalBooked}</p>
          <p className="text-xs text-teal-600 font-medium">Taux présence : {showRate}%</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Confirmés
            </p>
            <span className="rounded-lg bg-teal-50 p-2 text-teal-700">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{confirmed}</p>
          <p className="text-xs text-slate-500">Validés par le client</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Honorés</p>
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
              <UserCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{showed}</p>
          <p className="text-xs text-emerald-600 font-medium">Rendez-vous tenus</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">No-Show</p>
            <span className="rounded-lg bg-amber-50 p-2 text-amber-700">
              <AlertCircle className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{noShow}</p>
          <p className="text-xs text-amber-600 font-medium">Absences constatées</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Annulés</p>
            <span className="rounded-lg bg-rose-50 p-2 text-rose-700">
              <XCircle className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{cancelled}</p>
          <p className="text-xs text-rose-600 font-medium">Annulations préalables</p>
        </div>
      </div>

      {/* Breakdown by Calendar */}
      {byCalendar.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900">Répartition par calendrier</h3>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {byCalendar.map((cal: any) => (
              <div
                key={cal.calendar}
                className="rounded-lg border border-slate-100 bg-slate-50/50 p-3"
              >
                <p className="text-xs font-semibold text-slate-800">{cal.calendar}</p>
                <p className="mt-1 text-lg font-bold text-teal-700">{cal.count} rdv</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Appointment List Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 className="text-sm font-semibold text-slate-900">Rendez-vous sur la période</h3>
          <p className="text-xs text-slate-500">
            Suivi direct des sessions clients et liens de visio
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3">Titre & Objet</th>
                <th className="px-6 py-3">Contact</th>
                <th className="px-6 py-3">Calendrier</th>
                <th className="px-6 py-3">Date & Heure</th>
                <th className="px-6 py-3">Statut</th>
                <th className="px-6 py-3 text-right">Lien Visio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {appointmentList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                    Aucun rendez-vous planifié sur cette période.
                  </td>
                </tr>
              ) : (
                appointmentList.map((appt: any) => (
                  <tr key={appt.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3 font-semibold text-slate-900">{appt.title}</td>
                    <td className="px-6 py-3">{appt.contactName}</td>
                    <td className="px-6 py-3 text-slate-500">{appt.calendarName}</td>
                    <td className="px-6 py-3 font-medium text-slate-700">{appt.startAt}</td>
                    <td className="px-6 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          appt.status === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : appt.status === 'CANCELLED'
                              ? 'bg-rose-50 text-rose-700'
                              : appt.status === 'NO_SHOW'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-teal-50 text-teal-700'
                        }`}
                      >
                        {appt.status}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right">
                      {appt.meetingUrl ? (
                        <a
                          href={appt.meetingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-teal-600 hover:text-teal-700 font-medium"
                        >
                          <Video className="h-3.5 w-3.5" /> Rejoindre
                        </a>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
