'use client';

import React, { useState, useEffect } from 'react';
import {
  Kanban,
  Plus,
  Trash2,
  Edit2,
  Check,
  Save,
  Loader2,
  GripVertical,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

interface PipelineStage {
  id?: string;
  name: string;
  probability?: number;
  color?: string;
  reportVisible?: boolean;
  position?: number;
}

interface Pipeline {
  id: string;
  name: string;
  stages: PipelineStage[];
  _count?: { deals: number };
}

export function PipelinesSettingsClient() {
  const { toast } = useToast();
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal create/edit
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [stages, setStages] = useState<PipelineStage[]>([
    { name: 'Nouveau Lead', probability: 10, color: '#0d9488', reportVisible: true },
    { name: 'Contact Établi', probability: 30, color: '#0284c7', reportVisible: true },
    { name: 'Rendez-vous Fixé', probability: 60, color: '#f59e0b', reportVisible: true },
    { name: 'Gagné (Client)', probability: 100, color: '#10b981', reportVisible: true },
  ]);
  const [saving, setSaving] = useState(false);

  const loadPipelines = async () => {
    setLoading(true);
    try {
      const res = await api<{ pipelines: Pipeline[] }>('/api/syncrolum/settings/pipelines');
      setPipelines(res?.pipelines || []);
    } catch {
      toast('Impossible de charger les pipelines', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPipelines();
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setFormName('');
    setStages([
      { name: 'Nouveau Lead', probability: 10, color: '#0d9488', reportVisible: true },
      { name: 'Contact Établi', probability: 30, color: '#0284c7', reportVisible: true },
      { name: 'Rendez-vous Fixé', probability: 60, color: '#f59e0b', reportVisible: true },
      { name: 'Gagné (Client)', probability: 100, color: '#10b981', reportVisible: true },
    ]);
    setShowModal(true);
  };

  const openEditModal = (p: Pipeline) => {
    setEditingId(p.id);
    setFormName(p.name);
    setStages(p.stages && p.stages.length > 0 ? p.stages : [{ name: 'Étape 1', probability: 50 }]);
    setShowModal(true);
  };

  const handleAddStage = () => {
    setStages([
      ...stages,
      {
        name: `Nouvelle étape ${stages.length + 1}`,
        probability: 50,
        color: '#0d9488',
        reportVisible: true,
      },
    ]);
  };

  const handleRemoveStage = (idx: number) => {
    if (stages.length <= 1) {
      toast('Un pipeline doit comporter au moins une étape', 'error');
      return;
    }
    setStages(stages.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast('Le nom du pipeline est requis', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await api(`/api/syncrolum/settings/pipelines/${editingId}`, {
          method: 'PATCH',
          body: { name: formName, stages },
        });
        toast('Pipeline mis à jour !', 'success');
      } else {
        await api('/api/syncrolum/settings/pipelines', {
          method: 'POST',
          body: { name: formName, stages },
        });
        toast('Pipeline créé avec succès !', 'success');
      }
      setShowModal(false);
      void loadPipelines();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la sauvegarde', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce pipeline ?')) return;
    try {
      await api(`/api/syncrolum/settings/pipelines/${id}`, { method: 'DELETE' });
      toast('Pipeline supprimé avec succès !', 'success');
      void loadPipelines();
    } catch (err: any) {
      toast(err?.message || 'Impossible de supprimer', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Kanban className="w-5 h-5 text-teal-700" />
            <span>Opportunités & Pipelines</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configurez vos cycles de vente, vos étapes clés, vos pourcentages de probabilité et le
            calcul prévisionnel de chiffre d'affaires.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>+ Créer un pipeline</span>
        </button>
      </div>

      {/* Pipelines List */}
      <div className="space-y-4">
        {loading ? (
          <div className="py-20 flex items-center justify-center text-teal-700">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
        ) : pipelines.length === 0 ? (
          <div className="p-8 text-center bg-white border border-slate-200 rounded-xl text-xs text-slate-500">
            Aucun pipeline configuré. Cliquez sur « + Créer un pipeline » pour modéliser votre
            tunnel commercial.
          </div>
        ) : (
          pipelines.map((p) => (
            <div
              key={p.id}
              className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm hover:border-teal-200 transition space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center font-bold text-xs">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{p.name}</h3>
                    <p className="text-[11px] text-slate-400">
                      {p.stages?.length || 0} étapes configurées
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEditModal(p)}
                    className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-slate-50 rounded-lg transition"
                    title="Modifier"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="Supprimer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Stages visual ribbon */}
              <div className="flex items-center gap-2 overflow-x-auto pt-2 pb-1">
                {p.stages?.map((stage, i) => (
                  <React.Fragment key={stage.id || i}>
                    <div className="flex-shrink-0 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-teal-600" />
                      <span className="font-medium text-slate-800">{stage.name}</span>
                      {stage.probability !== undefined && (
                        <span className="text-[10px] font-bold text-slate-400">
                          {stage.probability}%
                        </span>
                      )}
                    </div>
                    {i < p.stages.length - 1 && (
                      <ArrowRight className="w-3 h-3 text-slate-300 flex-shrink-0" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal Create / Edit */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-xl max-w-xl w-full p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Kanban className="w-4 h-4 text-teal-700" />
                <span>{editingId ? 'Modifier le pipeline' : 'Créer un nouveau pipeline'}</span>
              </h3>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nom du pipeline *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Tunnel Vente Immo, Prospection B2B..."
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>

            {/* Stages Builder */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Étapes du Pipeline
                </span>
                <button
                  type="button"
                  onClick={handleAddStage}
                  className="text-xs font-semibold text-teal-700 hover:text-teal-800"
                >
                  + Ajouter une étape
                </button>
              </div>

              <div className="space-y-2">
                {stages.map((stage, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <GripVertical className="w-3.5 h-3.5 text-slate-400 cursor-grab" />
                    <input
                      type="text"
                      placeholder="Nom de l'étape"
                      value={stage.name}
                      onChange={(e) => {
                        const copy = [...stages];
                        const targetStage = copy[idx];
                        if (targetStage) {
                          copy[idx] = { ...targetStage, name: e.target.value };
                          setStages(copy);
                        }
                      }}
                      className="flex-1 text-xs px-2.5 py-1.5 border border-slate-200 rounded-md bg-white focus:outline-none focus:border-teal-600"
                    />
                    <div className="flex items-center gap-1 w-24">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="%"
                        value={stage.probability ?? 50}
                        onChange={(e) => {
                          const copy = [...stages];
                          const targetStage = copy[idx];
                          if (targetStage) {
                            copy[idx] = {
                              ...targetStage,
                              probability: parseInt(e.target.value) || 0,
                            };
                            setStages(copy);
                          }
                        }}
                        className="w-14 text-xs px-2 py-1.5 border border-slate-200 rounded-md bg-white text-right focus:outline-none focus:border-teal-600"
                      />
                      <span className="text-slate-400 text-xs">%</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveStage(idx)}
                      className="p-1 text-slate-400 hover:text-red-600 transition"
                      title="Supprimer cette étape"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-3.5 py-2 border border-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-100 transition"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{editingId ? 'Mettre à jour' : 'Créer le pipeline'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
