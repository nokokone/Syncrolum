'use client';

import React from 'react';
import { Phone, PhoneCall, PhoneIncoming, PhoneMissed, Clock } from 'lucide-react';

interface CallsTabProps {
  data: any;
  loading?: boolean;
}

export function CallsTab({ data, loading = false }: CallsTabProps) {
  if (loading && !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
      </div>
    );
  }

  const totalCalls = data?.totalCalls || 0;
  const answeredCalls = data?.answeredCalls || 0;
  const missedCalls = data?.missedCalls || 0;
  const avgDurationSeconds = data?.avgDurationSeconds || 0;
  const answerRate = data?.answerRate || 0;
  const callLogs = data?.callLogs || [];

  const minutes = Math.floor(avgDurationSeconds / 60);
  const seconds = avgDurationSeconds % 60;
  const formattedDuration = `${minutes}m ${seconds}s`;

  return (
    <div className="space-y-6 p-6">
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Appels
            </p>
            <span className="rounded-lg bg-teal-50 p-2 text-teal-700">
              <Phone className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{totalCalls}</p>
          <p className="text-xs text-slate-500">Taux de réponse : {answerRate}%</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Appels Répondus
            </p>
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
              <PhoneIncoming className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{answeredCalls}</p>
          <p className="text-xs text-emerald-600 font-medium">Conversations établies</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Appels Manqués
            </p>
            <span className="rounded-lg bg-rose-50 p-2 text-rose-700">
              <PhoneMissed className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{missedCalls}</p>
          <p className="text-xs text-rose-500 font-medium">À relancer</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Durée Moyenne
            </p>
            <span className="rounded-lg bg-teal-50 p-2 text-teal-700">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {formattedDuration}
          </p>
          <p className="text-xs text-slate-500">Par appel abouti</p>
        </div>
      </div>

      {/* Call Logs Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 className="text-sm font-semibold text-slate-900">Journal des appels récents</h3>
          <p className="text-xs text-slate-500">
            Historique des communications téléphoniques et actions d'appels
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3">Date & Heure</th>
                <th className="px-6 py-3">Contact</th>
                <th className="px-6 py-3">Numéro</th>
                <th className="px-6 py-3">Direction</th>
                <th className="px-6 py-3">Statut</th>
                <th className="px-6 py-3 text-right">Durée</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {callLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                    Aucun appel enregistré pour cette période.
                  </td>
                </tr>
              ) : (
                callLogs.map((log: any) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3 font-medium text-slate-900">{log.date}</td>
                    <td className="px-6 py-3">{log.contactName}</td>
                    <td className="px-6 py-3 text-slate-500">{log.phone}</td>
                    <td className="px-6 py-3">
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        {log.direction}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          log.status === 'ANSWERED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {log.status === 'ANSWERED' ? 'Répondu' : 'Manqué'}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right font-medium text-slate-700">
                      {log.durationSeconds > 0
                        ? `${Math.floor(log.durationSeconds / 60)}m ${log.durationSeconds % 60}s`
                        : '0s'}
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
