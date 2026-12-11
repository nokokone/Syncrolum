'use client';

import React from 'react';
import { Target, Users, DollarSign, Layers } from 'lucide-react';

interface AttributionTabProps {
  data: any;
  loading?: boolean;
  mode: 'SOURCE' | 'CONVERSION';
  onModeChange: (mode: 'SOURCE' | 'CONVERSION') => void;
}

export function AttributionTab({ data, loading = false, mode, onModeChange }: AttributionTabProps) {
  if (loading && !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
      </div>
    );
  }

  const bySource = data?.bySource || [];
  const detailedRows = data?.detailedRows || [];
  const maxContacts = Math.max(1, ...bySource.map((s: any) => s.contacts));

  return (
    <div className="space-y-6 p-6">
      {/* Mode Switcher */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Rapport d'attribution multicanal
          </h2>
          <p className="text-xs text-slate-500">
            Identifiez l'origine précise de vos leads, clients et revenus générés
          </p>
        </div>
        <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => onModeChange('SOURCE')}
            className={`rounded px-3 py-1.5 transition ${
              mode === 'SOURCE'
                ? 'bg-white font-semibold text-teal-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Rapport par source
          </button>
          <button
            type="button"
            onClick={() => onModeChange('CONVERSION')}
            className={`rounded px-3 py-1.5 transition ${
              mode === 'CONVERSION'
                ? 'bg-white font-semibold text-teal-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Rapport de conversion
          </button>
        </div>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Revenu attribué
            </p>
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
              <DollarSign className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {data?.formattedRevenue || '0 XOF'}
          </p>
          <p className="text-xs text-slate-500">Généré sur la période sélectionnée</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Contacts convertis
            </p>
            <span className="rounded-lg bg-teal-50 p-2 text-teal-700">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {data?.totalConvertedContacts || 0}
          </p>
          <p className="text-xs text-slate-500">Clients ayant signé ou payé</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Taux de conversion
            </p>
            <span className="rounded-lg bg-teal-50 p-2 text-teal-700">
              <Target className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {data?.conversionRate || 0}%
          </p>
          <p className="text-xs text-slate-500">Ratio contact → client final</p>
        </div>
      </div>

      {/* Breakdown by source visual table */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900">
          Performance par canal d'acquisition
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Répartition des contacts créés, opportunités gagnées et revenus par canal
        </p>

        <div className="mt-6 space-y-4">
          {bySource.map((item: any) => {
            const barPct = Math.round((item.contacts / maxContacts) * 100);
            return (
              <div key={item.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="font-semibold text-slate-800">{item.source}</span>
                  <div className="flex items-center gap-4 text-slate-600">
                    <span>{item.contacts} contact(s)</span>
                    <span className="font-semibold text-teal-700">
                      {item.conversionRate}% conv.
                    </span>
                    <span className="font-bold text-emerald-700">{item.formattedRevenue}</span>
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-600 transition-all duration-500"
                    style={{ width: `${Math.max(item.contacts > 0 ? 5 : 0, barPct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Detailed conversions log */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Dernières conversions enregistrées
          </h3>
          <p className="text-xs text-slate-500">
            Traçabilité directe des affaires et paiements validés
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3">Opportunité / Deal</th>
                <th className="px-6 py-3">Source d'attribution</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3 text-right">Montant</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {detailedRows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-slate-400">
                    Aucune conversion enregistrée pour cette période.
                  </td>
                </tr>
              ) : (
                detailedRows.map((r: any) => (
                  <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3 font-medium text-slate-900">{r.name}</td>
                    <td className="px-6 py-3">
                      <span className="inline-flex items-center rounded-md bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-700">
                        {r.source}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-slate-500">{r.date}</td>
                    <td className="px-6 py-3 text-right font-bold text-emerald-700">
                      {r.formattedValue}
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
