'use client';

import React, { useState } from 'react';
import { X, LayoutTemplate, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

interface AIStudioSaveTemplateModalProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  projectName: string;
}

export function AIStudioSaveTemplateModal({
  open,
  onClose,
  projectId,
  projectName,
}: AIStudioSaveTemplateModalProps) {
  const { toast } = useToast();
  const [title, setTitle] = useState(projectName);
  const [description, setDescription] = useState(
    `Modèle d'équipe basé sur le projet ${projectName}`
  );
  const [category, setCategory] = useState('BUSINESS');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast('Veuillez renseigner un titre pour le modèle.', 'error');
      return;
    }

    setSaving(true);
    try {
      await api('/api/syncrolum/ai-studio/templates', {
        method: 'POST',
        body: {
          action: 'save-from-project',
          projectId,
          title: title.trim(),
          description: description.trim(),
          category,
        },
      });

      toast('Modèle d’équipe enregistré avec succès !', 'success');
      onClose();
    } catch {
      toast('Erreur lors de la sauvegarde du modèle.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
              <LayoutTemplate className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Enregistrer comme modèle d’équipe
              </h3>
              <p className="text-xs text-slate-500">
                Partagez ce projet avec tous les membres de votre organisation.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nom du modèle
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
              placeholder="Ex: Site Vitrine Corporate 2026"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catégorie métier
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            >
              <option value="BUSINESS">Business & Entreprise</option>
              <option value="MARKETING">Marketing & Tunnels de Vente</option>
              <option value="ECOMMERCE">E-Commerce & Boutiques</option>
              <option value="FORMATION">Formations & Académies</option>
              <option value="MLM">Marketing de Réseau (MLM)</option>
              <option value="WEB_APP">Applications Métier (Web App)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description & consignes d’usage
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
              placeholder="Décrivez l’objectif de ce modèle et à qui il est destiné..."
            />
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-600 space-y-1">
            <div className="font-semibold text-slate-800 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              Ce qui sera sauvegardé :
            </div>
            <p>• L’ensemble des pages actuelles et leur structure (LayoutTree).</p>
            <p>• Le Design DNA (palette de couleurs et typographies).</p>
            <p>• Les fichiers personnalisés et intégrations configurées.</p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-teal-600 text-xs font-bold text-white hover:bg-teal-700 transition disabled:opacity-50 shadow-xs"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Enregistrement...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Enregistrer le modèle</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
