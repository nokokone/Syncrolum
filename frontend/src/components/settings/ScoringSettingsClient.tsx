'use client';

import React, { useState, useEffect } from 'react';
import { Target, Plus, Trash2, Edit2, Loader2, Save } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

interface ScoringRule {
  id: string;
  name: string;
  triggerEvent: string;
  points: number;
  isActive: boolean;
  createdAt: string;
}

export function ScoringSettingsClient() {
  const { toast } = useToast();
  const [rules, setRules] = useState<ScoringRule[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal create
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    name: '',
    triggerEvent: 'EMAIL_OPENED',
    points: 10,
    isActive: true,
  });
  const [saving, setSaving] = useState(false);

  const loadRules = async () => {
    setLoading(true);
    try {
      const res = await api<{ rules: ScoringRule[] }>('/api/syncrolum/settings/scoring');
      setRules(res?.rules || []);
    } catch {
      toast('Impossible de charger les règles de scoring', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRules();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await api('/api/syncrolum/settings/scoring', {
        method: 'POST',
        body: form,
      });
      toast('Règle de scoring ajoutée !', 'success');
      setShowModal(false);
      setForm({ name: '', triggerEvent: 'EMAIL_OPENED', points: 10, isActive: true });
      void loadRules();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la création', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cette règle ?')) return;
    try {
      await api(`/api/syncrolum/settings/scoring?id=${id}`, { method: 'DELETE' });
      toast('Règle supprimée', 'success');
      void loadRules();
    } catch (err: any) {
      toast(err?.message || 'Impossible de supprimer', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Target className="w-5 h-5 text-teal-700" />
            <span>Gestion du Scoring des Leads</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Attribuez des points aux prospects en fonction de leurs interactions (ouvertures
            d’emails, clics, visites web, formulaires soumis).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>+ Nouvelle Règle</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-20 flex items-center justify-center text-teal-700">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
        ) : rules.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-xs">
            Aucune règle de scoring configurée. Cliquez sur « + Nouvelle Règle » pour évaluer
            l'engagement de vos prospects.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-medium">
                  <th className="py-3 px-4">Nom de la règle</th>
                  <th className="py-3 px-4">Événement déclencheur</th>
                  <th className="py-3 px-4">Points attribués</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rules.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4 font-semibold text-slate-900">{r.name}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                      {r.triggerEvent}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded text-[11px]">
                        +{r.points} pts
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          r.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {r.isActive ? 'Actif' : 'Désactivé'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Target className="w-4 h-4 text-teal-700" />
              <span>Créer une règle de scoring</span>
            </h3>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nom de la règle *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Ouverture d'un email de prospection"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Événement déclencheur
              </label>
              <select
                value={form.triggerEvent}
                onChange={(e) => setForm({ ...form, triggerEvent: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="EMAIL_OPENED">Ouverture d'un email</option>
                <option value="LINK_CLICKED">Clic sur un lien</option>
                <option value="FORM_SUBMITTED">Formulaire soumis</option>
                <option value="APPOINTMENT_BOOKED">Rendez-vous réservé</option>
                <option value="PAGE_VIEW">Visite de page web</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Points attribués (+/-)
              </label>
              <input
                type="number"
                required
                value={form.points}
                onChange={(e) => setForm({ ...form, points: parseInt(e.target.value) || 0 })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-3 py-1.5 border border-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-100"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Enregistrer la règle</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
