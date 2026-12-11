'use client';

import { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { api } from '@/lib/api';
import { Sparkles, CheckCircle2, TrendingUp, AlertCircle, RefreshCw, Loader2 } from 'lucide-react';

interface SummaryData {
  strengths: string[];
  improvements: string[];
  overallSentiment: 'EXCELLENT' | 'POSITIF' | 'MITIGÉ' | 'ATTENTION';
  executiveSummary: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export function AiSummaryModal({ open, onClose }: Props) {
  const [data, setData] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [totalAnalyzed, setTotalAnalyzed] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function loadSummary() {
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ ok: boolean; summary: SummaryData; totalAnalyzed: number }>(
        '/api/syncrolum/reputation/reviews/ai-summary',
        { method: 'POST' },
      );
      if (res?.summary) {
        setData(res.summary);
        setTotalAnalyzed(res.totalAnalyzed || 0);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la génération du résumé');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open) {
      void loadSummary();
    }
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Résumé intelligent des avis (Avis IA)"
      maxWidth="lg"
    >
      <div className="space-y-5">
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-10 h-10 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-medium text-slate-700">
              Analyse en cours de vos avis clients par l’intelligence artificielle...
            </p>
            <p className="text-xs text-slate-500">Extraction des points forts et axes de progrès</p>
          </div>
        ) : data ? (
          <>
            {/* Header Score & Sentiment */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-xl bg-teal-50 border border-teal-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-teal-800 uppercase tracking-wider">
                    Sentiment Global
                  </div>
                  <div className="text-lg font-bold text-teal-950 flex items-center gap-2">
                    {data.overallSentiment}
                    <span className="text-xs font-normal text-teal-700 bg-teal-100 px-2 py-0.5 rounded-full">
                      {totalAnalyzed} avis pris en compte
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void loadSummary()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-800 bg-white border border-teal-200 hover:bg-teal-50 px-3 py-1.5 rounded-lg transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Actualiser l'analyse
              </button>
            </div>

            {/* Synthèse exécutive */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                Synthèse Exécutive
              </h4>
              <p className="text-sm text-slate-700 leading-relaxed">{data.executiveSummary}</p>
            </div>

            {/* Grille Points Forts & Axes d'amélioration */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm mb-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Points forts reconnus
                </div>
                <ul className="space-y-2 text-xs text-slate-700">
                  {data.strengths.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 flex-shrink-0" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/50">
                <div className="flex items-center gap-2 text-amber-800 font-bold text-sm mb-3">
                  <TrendingUp className="w-4 h-4 text-amber-600" />
                  Axes de progression
                </div>
                <ul className="space-y-2 text-xs text-slate-700">
                  {data.improvements.map((imp, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-600 mt-1.5 flex-shrink-0" />
                      <span>{imp}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        ) : null}

        <div className="flex justify-end pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </Modal>
  );
}
