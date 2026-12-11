'use client';

import { useState } from 'react';
import {
  MapPin,
  CheckCircle2,
  Circle,
  Sparkles,
  TrendingUp,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
  Loader2,
  Check,
} from 'lucide-react';
import { api } from '@/lib/api';

interface GbpData {
  isConnected: boolean;
  businessName: string;
  placeId: string;
  scorePercent: number;
  checklist: Array<{
    id: string;
    title: string;
    description: string;
    weight: number;
    completed: boolean;
  }>;
  rating: number;
  reviewCount: number;
}

interface Props {
  data: GbpData | null;
  loading: boolean;
  onReload: () => void;
}

export function GbpOptimizationTab({ data, loading, onReload }: Props) {
  const [updating, setUpdating] = useState(false);
  const [businessName, setBusinessName] = useState(data?.businessName || '');
  const [placeId, setPlaceId] = useState(data?.placeId || '');
  const [showConfig, setShowConfig] = useState(false);

  if (loading && !data) {
    return (
      <div className="py-20 text-center space-y-2">
        <Loader2 className="w-8 h-8 text-teal-600 animate-spin mx-auto" />
        <p className="text-xs font-medium text-slate-500">
          Chargement de l'audit Google Business Profile...
        </p>
      </div>
    );
  }

  if (!data) return null;

  async function handleToggleTask(taskId: string, currentCompleted: boolean) {
    setUpdating(true);
    try {
      const currentTasks = data?.checklist.filter((t) => t.completed).map((t) => t.id) || [];
      const newTasks = currentCompleted
        ? currentTasks.filter((id) => id !== taskId)
        : [...currentTasks, taskId];

      await api('/api/syncrolum/reputation/gbp', {
        method: 'PATCH',
        body: JSON.stringify({
          completedTasks: newTasks,
        }),
      });
      onReload();
    } finally {
      setUpdating(false);
    }
  }

  async function handleSaveSettings() {
    setUpdating(true);
    try {
      await api('/api/syncrolum/reputation/gbp', {
        method: 'PATCH',
        body: JSON.stringify({
          connected: true,
          businessName: businessName.trim() || undefined,
          placeId: placeId.trim() || undefined,
        }),
      });
      setShowConfig(false);
      onReload();
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header avec score d'optimisation */}
      <div className="rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50/90 via-white to-emerald-50/60 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-800 bg-teal-100 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-teal-700" />
                SEO Local & Google Maps
              </span>
              <span
                className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  data.isConnected
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {data.isConnected ? 'Fiche Google connectée' : 'Connexion recommandée'}
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Audit & Optimisation Google Business Profile (GBP)
            </h2>
            <p className="text-xs text-slate-600 max-w-xl">
              Une fiche Google optimisée à plus de 80% génère jusqu’à 5 fois plus d’appels
              téléphoniques et de visites physiques.
            </p>
          </div>

          {/* Jauge circulaire de score */}
          <div className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm self-start sm:self-auto">
            <div className="relative w-16 h-16 flex items-center justify-center">
              <svg className="w-16 h-16 transform -rotate-90">
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  stroke="currentColor"
                  strokeWidth="5"
                  className="text-slate-100"
                  fill="transparent"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  stroke="currentColor"
                  strokeWidth="5"
                  className="text-teal-600 transition-all duration-700"
                  strokeDasharray={2 * Math.PI * 26}
                  strokeDashoffset={2 * Math.PI * 26 * (1 - data.scorePercent / 100)}
                  fill="transparent"
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute font-bold text-base text-slate-900">
                {data.scorePercent}%
              </span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Score d'optimisation</div>
              <div className="text-[11px] text-slate-500">
                {data.scorePercent >= 80
                  ? 'Excellente visibilité'
                  : 'Des axes d’amélioration prioritaires'}
              </div>
            </div>
          </div>
        </div>

        {/* Bouton pour configurer / relier la fiche */}
        <div className="mt-4 pt-4 border-t border-teal-100 flex items-center justify-between">
          <span className="text-xs text-slate-600">
            Établissement lié : <strong>{data.businessName}</strong>
          </span>
          <button
            type="button"
            onClick={() => setShowConfig(!showConfig)}
            className="text-xs font-semibold text-teal-700 hover:text-teal-800 underline"
          >
            {showConfig ? 'Masquer la configuration' : 'Configurer le lien Google Place'}
          </button>
        </div>

        {showConfig && (
          <div className="mt-4 p-4 rounded-xl bg-white border border-slate-200 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Nom de l'établissement Google :
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Ex. Syncrolum Paris"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Lien de la fiche ou Google Place ID :
                </label>
                <input
                  type="text"
                  value={placeId}
                  onChange={(e) => setPlaceId(e.target.value)}
                  placeholder="https://maps.app.goo.gl/..."
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void handleSaveSettings()}
                disabled={updating}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-teal-600 text-white hover:bg-teal-700"
              >
                {updating ? 'Enregistrement...' : 'Enregistrer la fiche Google'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Checklist Interactive */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Checklist des actions prioritaires</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Cochez les étapes déjà réalisées ou cliquez sur une tâche pour appliquer les bonnes
            pratiques recommandées par Google.
          </p>
        </div>

        <div className="space-y-3">
          {data.checklist.map((task) => (
            <div
              key={task.id}
              onClick={() => void handleToggleTask(task.id, task.completed)}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3.5 ${
                task.completed
                  ? 'border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50/60'
                  : 'border-slate-200 bg-white hover:border-teal-500 hover:shadow-sm'
              }`}
            >
              <div className="mt-0.5">
                {task.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-300" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4
                    className={`text-xs font-bold ${
                      task.completed ? 'text-emerald-950 line-through opacity-80' : 'text-slate-900'
                    }`}
                  >
                    {task.title}
                  </h4>
                  <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                    +{task.weight}%
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{task.description}</p>
              </div>

              <div className="self-center">
                <span
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg ${
                    task.completed
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-700 hover:bg-teal-50 hover:text-teal-800'
                  }`}
                >
                  {task.completed ? 'Validé' : 'Marquer comme fait'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
