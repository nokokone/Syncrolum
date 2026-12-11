'use client';

import React from 'react';
import {
  Users,
  LineChart,
  BarChart3,
  CheckSquare,
  CalendarCheck,
  LayoutGrid,
  Megaphone,
} from 'lucide-react';

interface OverviewTabProps {
  data: any;
  loading?: boolean;
}

export function OverviewTab({ data, loading = false }: OverviewTabProps) {
  if (loading && !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
      </div>
    );
  }

  const kpis = data?.kpis || {
    contacts: { total: 0, inRange: 0 },
    opportunities: { total: 0, inRange: 0, open: 0 },
    wonDeals: { count: 0, revenue: 0, formattedRevenue: '0 XOF' },
    tasks: { total: 0, inRange: 0, done: 0, completionPercent: 0 },
    appointments: { total: 0, inRange: 0 },
    forms: { total: 0, submissionsInRange: 0 },
    campaigns: { total: 0, inRange: 0 },
  };

  const kpiCards = [
    {
      label: 'Contacts',
      value: kpis.contacts.total,
      sub: `${kpis.contacts.inRange} sur la période`,
      icon: Users,
      iconBg: 'bg-teal-50',
      iconText: 'text-teal-700',
    },
    {
      label: 'Opportunités',
      value: kpis.opportunities.total,
      sub: `${kpis.opportunities.open} ouverte(s)`,
      icon: LineChart,
      iconBg: 'bg-teal-50',
      iconText: 'text-teal-700',
    },
    {
      label: 'Deals gagnés',
      value: kpis.wonDeals.count,
      sub: kpis.wonDeals.formattedRevenue,
      icon: BarChart3,
      iconBg: 'bg-emerald-50',
      iconText: 'text-emerald-700',
    },
    {
      label: 'Tâches',
      value: kpis.tasks.total,
      sub: `${kpis.tasks.completionPercent}% terminées`,
      icon: CheckSquare,
      iconBg: 'bg-teal-50',
      iconText: 'text-teal-700',
    },
    {
      label: 'Rendez-vous',
      value: kpis.appointments.total,
      sub: `${kpis.appointments.inRange} sur la période`,
      icon: CalendarCheck,
      iconBg: 'bg-teal-50',
      iconText: 'text-teal-700',
    },
    {
      label: 'Formulaires',
      value: kpis.forms.total,
      sub: `${kpis.forms.submissionsInRange} soumission(s)`,
      icon: LayoutGrid,
      iconBg: 'bg-teal-50',
      iconText: 'text-teal-700',
    },
    {
      label: 'Campagnes',
      value: kpis.campaigns.total,
      sub: `${kpis.campaigns.inRange} active(s)`,
      icon: Megaphone,
      iconBg: 'bg-teal-50',
      iconText: 'text-teal-700',
    },
  ];

  const contactsByStage = data?.contactsByStage || [
    { stage: 'LEAD', count: 0, pct: 0 },
    { stage: 'PROSPECT', count: 0, pct: 0 },
    { stage: 'CUSTOMER', count: 0, pct: 0 },
    { stage: 'CHURNED', count: 0, pct: 0 },
  ];

  const activityTimeline: Array<{
    date: string;
    contacts: number;
    wonDeals: number;
    appointments: number;
  }> = data?.activityTimeline || [];

  const maxVal = Math.max(
    1,
    ...activityTimeline.map((t) => Math.max(t.contacts, t.wonDeals, t.appointments)),
  );

  return (
    <div className="space-y-8 p-6">
      {/* 7 KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {kpi.label}
                </p>
                <div className={`rounded-lg ${kpi.iconBg} p-2 ${kpi.iconText}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{kpi.value}</p>
              {kpi.sub && <p className="mt-1 text-xs font-medium text-slate-500">{kpi.sub}</p>}
            </div>
          );
        })}
      </div>

      {/* Activity Timeline Chart */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Évolution de l'activité</h2>
            <p className="text-xs text-slate-500">
              Flux chronologique des nouveaux contacts, opportunités et rendez-vous
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-teal-600" /> Contacts
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Deals gagnés
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Rendez-vous
            </span>
          </div>
        </div>

        <div className="mt-6">
          {activityTimeline.length === 0 ? (
            <div className="flex h-40 items-center justify-center text-sm text-slate-400">
              Aucune activité enregistrée sur la période sélectionnée.
            </div>
          ) : (
            <div className="flex h-48 items-end gap-1 overflow-x-auto pt-6 pb-2 scrollbar-none">
              {activityTimeline.map((item, i) => {
                const hContacts = Math.round((item.contacts / maxVal) * 100);
                const hWon = Math.round((item.wonDeals / maxVal) * 100);
                const hAppt = Math.round((item.appointments / maxVal) * 100);
                return (
                  <div
                    key={item.date}
                    className="group relative flex flex-1 flex-col items-center min-w-[20px] h-full justify-end"
                  >
                    {/* Tooltip */}
                    <div className="absolute -top-10 z-10 hidden whitespace-nowrap rounded bg-slate-900 px-2 py-1 text-[10px] text-white shadow group-hover:block">
                      {item.date} : {item.contacts} contacts, {item.wonDeals} deals,{' '}
                      {item.appointments} rdv
                    </div>
                    {/* Bars stack or group */}
                    <div className="flex w-full items-end justify-center gap-0.5">
                      <div
                        className="w-1.5 rounded-t bg-teal-600 transition-all"
                        style={{ height: `${Math.max(4, hContacts)}%` }}
                      />
                      <div
                        className="w-1.5 rounded-t bg-emerald-500 transition-all"
                        style={{ height: `${Math.max(4, hWon)}%` }}
                      />
                      <div
                        className="w-1.5 rounded-t bg-amber-500 transition-all"
                        style={{ height: `${Math.max(4, hAppt)}%` }}
                      />
                    </div>
                    {i % Math.ceil(activityTimeline.length / 7) === 0 && (
                      <span className="mt-2 text-[10px] text-slate-400">{item.date.slice(5)}</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Stage Distribution */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900">
          Répartition des contacts par étape
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Progression de votre base CRM dans l'entonnoir commercial
        </p>

        <div className="mt-6 space-y-4">
          {contactsByStage.map((s: { stage: string; count: number; pct: number }) => (
            <div key={s.stage}>
              <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
                <span className="text-slate-700">{s.stage}</span>
                <span className="text-slate-500">
                  {s.count} contact(s) ({s.pct}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-600 transition-all duration-500"
                  style={{ width: `${s.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
