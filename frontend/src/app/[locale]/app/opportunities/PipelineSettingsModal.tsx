'use client';

import { useState, useEffect } from 'react';
import { X, Plus, Trash2, ArrowUp, ArrowDown, Loader2, PieChart, BarChart2 } from 'lucide-react';
import { api } from '@/lib/api';

export interface StageConfig {
  id?: string;
  name: string;
  color: string;
  position: number;
  includeInFunnelChart?: boolean;
  includeInStageDistribution?: boolean;
  isWon?: boolean;
  isLost?: boolean;
  _delete?: boolean;
}

export interface PipelineData {
  id?: string;
  name: string;
  isDefault?: boolean;
  stages: StageConfig[];
}

interface PipelineSettingsModalProps {
  open: boolean;
  onClose: () => void;
  pipeline?: PipelineData | null;
  onSaved: () => void;
}

const COLOR_PRESETS = [
  '#0d9488', // teal-600
  '#10b981', // emerald-500
  '#06b6d4', // cyan-500
  '#3b82f6', // blue-500
  '#8b5cf6', // purple-500
  '#f59e0b', // amber-500
  '#f43f5e', // rose-500
  '#64748b', // slate-500
];

export function PipelineSettingsModal({
  open,
  onClose,
  pipeline,
  onSaved,
}: PipelineSettingsModalProps) {
  const [name, setName] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [stages, setStages] = useState<StageConfig[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (pipeline) {
      setName(pipeline.name || '');
      setIsDefault(Boolean(pipeline.isDefault));
      setStages(
        (pipeline.stages || []).map((s, idx) => {
          const cfg: StageConfig = {
            name: s.name,
            color: s.color || '#0d9488',
            position: s.position ?? idx,
            includeInFunnelChart: s.includeInFunnelChart ?? true,
            includeInStageDistribution: s.includeInStageDistribution ?? true,
            isWon: s.isWon ?? false,
            isLost: s.isLost ?? false,
          };
          if (s.id) cfg.id = s.id;
          return cfg;
        }),
      );
    } else {
      setName('');
      setIsDefault(false);
      setStages([
        {
          name: 'Lead',
          color: '#64748b',
          position: 0,
          includeInFunnelChart: true,
          includeInStageDistribution: true,
        },
        {
          name: 'Contacté',
          color: '#06b6d4',
          position: 1,
          includeInFunnelChart: true,
          includeInStageDistribution: true,
        },
        {
          name: 'RDV Planifié',
          color: '#0d9488',
          position: 2,
          includeInFunnelChart: true,
          includeInStageDistribution: true,
        },
        {
          name: 'Proposition',
          color: '#3b82f6',
          position: 3,
          includeInFunnelChart: true,
          includeInStageDistribution: true,
        },
        {
          name: 'Gagné',
          color: '#10b981',
          position: 4,
          includeInFunnelChart: true,
          includeInStageDistribution: true,
          isWon: true,
        },
        {
          name: 'Perdu',
          color: '#ef4444',
          position: 5,
          includeInFunnelChart: true,
          includeInStageDistribution: true,
          isLost: true,
        },
      ]);
    }
    setErrorMsg('');
  }, [pipeline, open]);

  if (!open) return null;

  const handleAddStage = () => {
    const nextPos = stages.filter((s) => !s._delete).length;
    const nextColor = COLOR_PRESETS[nextPos % COLOR_PRESETS.length] || '#0d9488';
    setStages([
      ...stages,
      {
        name: `Nouvelle étape ${nextPos + 1}`,
        color: nextColor,
        position: nextPos,
        includeInFunnelChart: true,
        includeInStageDistribution: true,
      },
    ]);
  };

  const handleRemoveStage = (index: number) => {
    const target = stages[index];
    if (!target) return;
    if (target.id) {
      // Mark for deletion on backend
      setStages(stages.map((s, idx) => (idx === index ? { ...s, _delete: true } : s)));
    } else {
      // New stage not yet persisted: just remove
      setStages(stages.filter((_, idx) => idx !== index));
    }
  };

  const handleMove = (index: number, direction: 'UP' | 'DOWN') => {
    const visibleStages = stages.filter((s) => !s._delete);
    const targetIdx = direction === 'UP' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= visibleStages.length) return;

    const newStages = [...stages];
    const itemA = newStages[index];
    const itemB = newStages[targetIdx];
    if (!itemA || !itemB) return;

    newStages[index] = itemB;
    newStages[targetIdx] = itemA;

    // Recalculate positions
    const reordered = newStages.map((s, idx) => ({ ...s, position: idx }));
    setStages(reordered);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Veuillez renseigner le nom du pipeline.');
      return;
    }

    const activeStages = stages.filter((s) => !s._delete);
    if (activeStages.length === 0) {
      setErrorMsg('Un pipeline doit comporter au moins une étape active.');
      return;
    }

    setIsSaving(true);
    setErrorMsg('');

    try {
      const payload = {
        name: name.trim(),
        isDefault,
        stages: stages.map((s, idx) => ({
          ...s,
          position: idx,
        })),
      };

      if (pipeline?.id) {
        await api.patch(`/api/syncrolum/opportunities/pipelines/${pipeline.id}`, payload);
      } else {
        await api.post('/api/syncrolum/opportunities/pipelines', payload);
      }

      onSaved();
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde du pipeline');
    } finally {
      setIsSaving(false);
    }
  };

  const visibleStages = stages.filter((s) => !s._delete);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {pipeline?.id ? 'Configurer le Pipeline' : 'Créer un nouveau Pipeline'}
            </h3>
            <p className="text-xs text-slate-500">
              Définissez les étapes de vente, l'ordre d'avancement et les indicateurs pour vos
              graphiques
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body form */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}

          {/* Nom du Pipeline & Pipeline par défaut */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nom du pipeline *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Pipeline Ventes B2B, Réseau MLM..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
            <div className="flex items-center gap-2 pb-2">
              <input
                type="checkbox"
                id="isDefault"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <label
                htmlFor="isDefault"
                className="text-xs font-medium text-slate-700 cursor-pointer"
              >
                Pipeline par défaut
              </label>
            </div>
          </div>

          {/* Gestion des étapes */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-slate-800">Étapes du Pipeline</h4>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                  {visibleStages.length}
                </span>
              </div>
              <button
                type="button"
                onClick={handleAddStage}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Ajouter une étape</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {visibleStages.map((stage, idx) => (
                <div
                  key={stage.id || idx}
                  className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3 hover:border-slate-300 transition-colors"
                >
                  {/* Poignées de déplacement */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, 'UP')}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === visibleStages.length - 1}
                      onClick={() => handleMove(idx, 'DOWN')}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-xs font-bold text-slate-400 w-4 text-center">
                      {idx + 1}
                    </span>
                  </div>

                  {/* Nom de l'étape */}
                  <div className="flex-1">
                    <input
                      type="text"
                      required
                      value={stage.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setStages(stages.map((s, i) => (i === idx ? { ...s, name: val } : s)));
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-teal-500 focus:outline-none"
                    />
                  </div>

                  {/* Sélecteur de couleur */}
                  <div className="flex items-center gap-1.5">
                    {COLOR_PRESETS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() =>
                          setStages(stages.map((s, i) => (i === idx ? { ...s, color: c } : s)))
                        }
                        className={`h-5 w-5 rounded-full transition-transform ${
                          stage.color === c ? 'scale-125 ring-2 ring-teal-500' : 'hover:scale-110'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>

                  {/* Options de graphiques : Entonnoir & Répartition */}
                  <div className="flex items-center gap-3 border-t sm:border-t-0 sm:border-l border-slate-200 pt-2 sm:pt-0 sm:pl-3 text-xs text-slate-600">
                    <label
                      title="Inclure dans le graphique d'entonnoir (Funnel Chart) du Tableau de bord"
                      className="flex items-center gap-1 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={stage.includeInFunnelChart}
                        onChange={(e) =>
                          setStages(
                            stages.map((s, i) =>
                              i === idx ? { ...s, includeInFunnelChart: e.target.checked } : s,
                            ),
                          )
                        }
                        className="h-3.5 w-3.5 rounded border-slate-300 text-teal-600"
                      />
                      <BarChart2 className="h-3.5 w-3.5 text-slate-500" />
                      <span className="text-[11px]">Entonnoir</span>
                    </label>

                    <label
                      title="Inclure dans la répartition par étape (Stage Distribution) du Tableau de bord"
                      className="flex items-center gap-1 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={stage.includeInStageDistribution}
                        onChange={(e) =>
                          setStages(
                            stages.map((s, i) =>
                              i === idx
                                ? { ...s, includeInStageDistribution: e.target.checked }
                                : s,
                            ),
                          )
                        }
                        className="h-3.5 w-3.5 rounded border-slate-300 text-teal-600"
                      />
                      <PieChart className="h-3.5 w-3.5 text-slate-500" />
                      <span className="text-[11px]">Répartition</span>
                    </label>
                  </div>

                  {/* Suppression */}
                  <div>
                    <button
                      type="button"
                      onClick={() => handleRemoveStage(idx)}
                      disabled={visibleStages.length <= 1}
                      title="Supprimer cette étape"
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actions Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition-colors disabled:opacity-50"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isSaving ? 'Enregistrement...' : 'Enregistrer le pipeline'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
