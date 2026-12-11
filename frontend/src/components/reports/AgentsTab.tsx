'use client';

import React from 'react';
import { Award, Users, DollarSign, CheckCircle2, Clock } from 'lucide-react';

interface AgentsTabProps {
  data: any;
  loading?: boolean;
}

export function AgentsTab({ data, loading = false }: AgentsTabProps) {
  if (loading && !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
      </div>
    );
  }

  const agents = data?.agents || [];
  const topPerformer = data?.topPerformer || '—';
  const formattedTeamRevenue = data?.formattedTeamRevenue || '0 XOF';
  const totalDealsClosed = data?.totalDealsClosed || 0;
  const totalAgents = data?.totalAgents || 0;

  return (
    <div className="space-y-6 p-6">
      {/* 4 Team KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Top Performer
            </p>
            <span className="rounded-lg bg-amber-50 p-2 text-amber-700">
              <Award className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-lg font-bold tracking-tight text-slate-900 truncate">
            {topPerformer}
          </p>
          <p className="text-xs text-amber-600 font-medium">Leader des ventes</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Revenu Équipe
            </p>
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
              <DollarSign className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-xl font-bold tracking-tight text-slate-900">
            {formattedTeamRevenue}
          </p>
          <p className="text-xs text-slate-500">Total généré sur la période</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Deals Gagnés
            </p>
            <span className="rounded-lg bg-teal-50 p-2 text-teal-700">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {totalDealsClosed}
          </p>
          <p className="text-xs text-teal-600 font-medium">Contrats signés</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Membres Actifs
            </p>
            <span className="rounded-lg bg-teal-50 p-2 text-teal-700">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{totalAgents}</p>
          <p className="text-xs text-slate-500">Agents et administrateurs</p>
        </div>
      </div>

      {/* Agents Performance Leaderboard Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Classement et performance individuelle
          </h3>
          <p className="text-xs text-slate-500">
            Détail des leads traités, contrats signés et volume financier généré
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3">Agent / Membre</th>
                <th className="px-6 py-3">Rôle</th>
                <th className="px-6 py-3 text-right">Leads Assignés</th>
                <th className="px-6 py-3 text-right">Deals Gagnés</th>
                <th className="px-6 py-3 text-right">Rendez-vous</th>
                <th className="px-6 py-3 text-right">Temps Moyen Rép.</th>
                <th className="px-6 py-3 text-right">Revenu Généré</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {agents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-slate-400">
                    Aucun agent trouvé dans cette organisation.
                  </td>
                </tr>
              ) : (
                agents.map((agent: any, index: number) => {
                  const initial = agent.name ? agent.name.charAt(0).toUpperCase() : 'A';
                  return (
                    <tr key={agent.userId} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-500">
                            #{index + 1}
                          </span>
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-white font-semibold text-xs shadow-xs">
                            {initial}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{agent.name}</p>
                            <p className="text-[11px] text-slate-400">{agent.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-3">
                        <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          {agent.role}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-right font-medium text-slate-700">
                        {agent.leadsAssigned}
                      </td>
                      <td className="px-6 py-3 text-right font-semibold text-teal-700">
                        {agent.opportunitiesWon}
                      </td>
                      <td className="px-6 py-3 text-right text-slate-700">
                        {agent.appointmentsHandled}
                      </td>
                      <td className="px-6 py-3 text-right text-slate-500">
                        {agent.avgResponseTimeMinutes} min
                      </td>
                      <td className="px-6 py-3 text-right font-bold text-emerald-700">
                        {agent.formattedRevenue}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
