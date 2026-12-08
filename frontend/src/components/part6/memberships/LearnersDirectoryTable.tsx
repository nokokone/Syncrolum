/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import {
  Users,
  Search,
  Download,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Award,
  ShieldCheck,
  Building2,
  MoreVertical,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import type { LearnerMember } from '@/types/part6';
import { MOCK_LEARNERS } from '@/lib/part6/mock-data';

export function LearnersDirectoryTable() {
  const [learners, setLearners] = useState<LearnerMember[]>(MOCK_LEARNERS);
  const [search, setSearch] = useState('');
  const [selectedCohort, setSelectedCohort] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  const cohorts = ['ALL', 'Cohorte 2026-A', 'Cohorte 2026-B'];

  const filtered = learners.filter((m) => {
    const matchesSearch =
      m.fullName.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase()) ||
      m.memberRef.toLowerCase().includes(search.toLowerCase()) ||
      m.organizationName.toLowerCase().includes(search.toLowerCase());
    const matchesCohort = selectedCohort === 'ALL' || m.cohort === selectedCohort;
    const matchesStatus = selectedStatus === 'ALL' || m.status === selectedStatus;
    return matchesSearch && matchesCohort && matchesStatus;
  });

  const handleExportCSV = () => {
    const headers = 'Matricule,Nom,Email,Organisation,Cohorte,Progression,XP,Statut\n';
    const rows = filtered
      .map(
        (l) =>
          `"${l.memberRef}","${l.fullName}","${l.email}","${l.organizationName}","${l.cohort}",${l.progressPct}%,${l.xpPoints},"${l.status}"`,
      )
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apprenants_syncrolum_${Date.now()}.csv`;
    a.click();
  };

  return (
    <div className="space-y-4">
      {/* 1. BARRE DE RECHERCHE, FILTRES & EXPORT */}
      <div className="bg-white border border-border-subtle rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
            <input
              type="text"
              placeholder="Rechercher par nom, email, matricule, clinique..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-border-subtle focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <select
            value={selectedCohort}
            onChange={(e) => setSelectedCohort(e.target.value)}
            className="text-xs p-2 rounded-lg border border-border-subtle bg-white"
          >
            <option value="ALL">Toutes les cohortes</option>
            <option value="Cohorte 2026-A">Cohorte 2026-A</option>
            <option value="Cohorte 2026-B">Cohorte 2026-B</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs p-2 rounded-lg border border-border-subtle bg-white"
          >
            <option value="ALL">Tous les statuts</option>
            <option value="ACTIVE">Actif</option>
            <option value="CERTIFIED_EIDAS">Certifié eIDAS</option>
            <option value="AT_RISK">À Risque</option>
            <option value="INACTIVE">Inactif</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-lg border border-border-subtle bg-white text-xs font-semibold text-text-secondary hover:bg-slate-50 flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-primary" />
            Exporter CSV / XLSX ({filtered.length})
          </button>
        </div>
      </div>

      {/* 2. TABLEAU HAUTE DENSITÉ */}
      <div className="bg-white border border-border-subtle rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 border-b border-border-subtle text-text-secondary font-semibold">
                <th className="py-3 px-4">Apprenant / Matricule</th>
                <th className="py-3 px-4">Établissement</th>
                <th className="py-3 px-4">Cohorte</th>
                <th className="py-3 px-4">Progression</th>
                <th className="py-3 px-4">XP</th>
                <th className="py-3 px-4">Certification eIDAS</th>
                <th className="py-3 px-4">Statut</th>
                <th className="py-3 px-4 text-right">Dernier Accès</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle text-text-primary">
              {filtered.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-text-primary">{l.fullName}</div>
                    <div className="text-[11px] text-text-tertiary font-mono">
                      {l.memberRef} · {l.email}
                    </div>
                  </td>

                  <td className="py-3 px-4 text-text-secondary">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-text-tertiary" />
                      <span>{l.organizationName}</span>
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-text-secondary border border-border-subtle">
                      {l.cohort}
                    </span>
                  </td>

                  <td className="py-3 px-4 w-40">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono font-semibold">{l.progressPct}%</span>
                        <span className="text-text-tertiary">
                          {l.lessonsCompleted}/{l.totalLessons} leçons
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-primary h-1.5 rounded-full"
                          style={{ width: `${l.progressPct}%` }}
                        />
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-4 font-mono font-semibold text-emerald-700">
                    +{l.xpPoints}
                  </td>

                  <td className="py-3 px-4">
                    {l.status === 'CERTIFIED_EIDAS' ? (
                      <div className="inline-flex items-center gap-1.5 text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-[11px] font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        Certifié eIDAS
                      </div>
                    ) : (
                      <span className="text-text-tertiary text-[11px]">En cours</span>
                    )}
                  </td>

                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        l.status === 'ACTIVE'
                          ? 'bg-emerald-100 text-emerald-800'
                          : l.status === 'CERTIFIED_EIDAS'
                            ? 'bg-blue-100 text-blue-800'
                            : l.status === 'AT_RISK'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {l.status === 'ACTIVE'
                        ? 'Actif'
                        : l.status === 'CERTIFIED_EIDAS'
                          ? 'Diplômé eIDAS'
                          : l.status === 'AT_RISK'
                            ? 'À Risque'
                            : 'Inactif'}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-right text-[11px] text-text-tertiary">
                    {new Date(l.lastAccessAtIso).toLocaleDateString('fr-FR', {
                      day: '2-digit',
                      month: 'short',
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer pagination */}
        <div className="p-3 bg-slate-50 border-t border-border-subtle flex items-center justify-between text-xs text-text-secondary">
          <span>
            Affichage de <strong>{filtered.length}</strong> membres sur 214
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled
              className="p-1 rounded border border-border-subtle bg-white text-text-tertiary disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-[11px] px-2">Page 1 / 1</span>
            <button
              type="button"
              disabled
              className="p-1 rounded border border-border-subtle bg-white text-text-tertiary disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
