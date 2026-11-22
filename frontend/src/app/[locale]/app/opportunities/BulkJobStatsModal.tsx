'use client';

import { useState, useEffect } from 'react';
import { X, Download, CheckCircle2, AlertTriangle, XCircle, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';

interface BulkJobStatsModalProps {
  open: boolean;
  jobId: string | null;
  onClose: () => void;
}

interface JobData {
  id: string;
  actionLabel: string;
  operation: string;
  status: string;
  totalRows: number;
  successRows: number;
  errorRows: number;
  warningRows: number;
  createdAt: string;
  completedAt?: string | null;
}

interface RowItem {
  id: string;
  lineNumber: number;
  identifier: string;
  objectType: string;
  resultType: 'CREATED' | 'UPDATED' | 'ERROR' | 'WARNING';
  message?: string | null;
  createdAt: string;
}

export function BulkJobStatsModal({ open, jobId, onClose }: BulkJobStatsModalProps) {
  const [loading, setLoading] = useState(true);
  const [job, setJob] = useState<JobData | null>(null);
  const [rows, setRows] = useState<RowItem[]>([]);
  const [filterType, setFilterType] = useState<string>('ALL');

  useEffect(() => {
    if (!open || !jobId) return;

    setLoading(true);
    api
      .get<{ job: JobData; rows: RowItem[] }>(
        `/api/syncrolum/opportunities/bulk-actions/${jobId}/stats`,
      )
      .then((res) => {
        if (res) {
          setJob(res.job);
          setRows(res.rows || []);
        }
      })
      .catch((err) => {
        console.error('Failed to load job stats:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [open, jobId]);

  if (!open || !jobId) return null;

  const filteredRows =
    filterType === 'ALL' ? rows : rows.filter((r) => r.resultType === filterType);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Rapport d'Exécution & Statistiques</h3>
            <p className="text-xs text-slate-500">
              {job?.actionLabel || 'Opération en masse'} •{' '}
              {job?.createdAt ? new Date(job.createdAt).toLocaleString('fr-FR') : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
            </div>
          ) : (
            <>
              {/* Cartes KPI */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <span className="block text-xs font-semibold text-slate-500">Total lignes</span>
                  <span className="text-2xl font-bold text-slate-900">{job?.totalRows || 0}</span>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                  <span className="block text-xs font-semibold text-emerald-800">Succès</span>
                  <span className="text-2xl font-bold text-emerald-700">
                    {job?.successRows || 0}
                  </span>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                  <span className="block text-xs font-semibold text-amber-800">Avertissements</span>
                  <span className="text-2xl font-bold text-amber-700">{job?.warningRows || 0}</span>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
                  <span className="block text-xs font-semibold text-rose-800">Erreurs</span>
                  <span className="text-2xl font-bold text-rose-700">{job?.errorRows || 0}</span>
                </div>
              </div>

              {/* Filtres & Bouton Télécharger Rapport */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {[
                    { id: 'ALL', label: 'Toutes les lignes' },
                    { id: 'ERROR', label: 'Erreurs uniquement' },
                    { id: 'WARNING', label: 'Avertissements' },
                    { id: 'CREATED', label: 'Créées' },
                    { id: 'UPDATED', label: 'Mises à jour' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setFilterType(tab.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        filterType === tab.id
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <a
                  href={`/api/syncrolum/opportunities/bulk-actions/${jobId}/stats?export=csv`}
                  download={`rapport_erreurs_job_${jobId}.csv`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Download className="h-4 w-4 text-slate-500" />
                  <span>Exporter le rapport CSV</span>
                </a>
              </div>

              {/* Tableau des lignes */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 w-16">Ligne</th>
                      <th className="py-2.5 px-3">Opportunité / Identifiant</th>
                      <th className="py-2.5 px-3 w-28">Résultat</th>
                      <th className="py-2.5 px-3">Message / Détails</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRows.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/50">
                        <td className="py-2 px-3 font-mono font-semibold text-slate-500">
                          #{r.lineNumber}
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-800">{r.identifier}</td>
                        <td className="py-2 px-3">
                          {r.resultType === 'CREATED' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                              Créée
                            </span>
                          )}
                          {r.resultType === 'UPDATED' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 border border-teal-200">
                              <CheckCircle2 className="h-3 w-3 text-teal-600" />
                              Mise à jour
                            </span>
                          )}
                          {r.resultType === 'WARNING' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200">
                              <AlertTriangle className="h-3 w-3 text-amber-600" />
                              Alerte
                            </span>
                          )}
                          {r.resultType === 'ERROR' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 border border-rose-200">
                              <XCircle className="h-3 w-3 text-rose-600" />
                              Erreur
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-slate-600">{r.message || '—'}</td>
                      </tr>
                    ))}
                    {filteredRows.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-400">
                          Aucune ligne trouvée pour ce filtre.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-100 px-6 py-3.5 bg-slate-50/50">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-200 px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-300 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
