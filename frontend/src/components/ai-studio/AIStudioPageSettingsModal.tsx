'use client';

import { useState, useEffect } from 'react';
import { Settings, Globe, Search, X, Check, Loader2, Sparkles } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';

export function AIStudioPageSettingsModal({
  open,
  onClose,
  projectId,
  page,
  onPageUpdated,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
  page: any;
  onPageUpdated: (updatedProject: any) => void;
}) {
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [path, setPath] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [keywords, setKeywords] = useState('');
  const [isHomePage, setIsHomePage] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (page) {
      setTitle(page.title || '');
      setPath(page.path || (page.isHomePage ? '/' : `/${page.slug || ''}`));
      setSeoTitle(page.seoTitle || page.seoMetaJson?.title || '');
      setSeoDescription(page.seoDescription || page.seoMetaJson?.description || '');
      setKeywords(page.seoMetaJson?.keywords || '');
      setIsHomePage(!!page.isHomePage);
    }
  }, [page]);

  if (!open || !page) return null;

  async function handleSave() {
    setIsSaving(true);
    try {
      const res = await api<{ success: boolean; message: string; project: any }>(
        `/api/syncrolum/ai-studio/projects/${projectId}/pages/${page.id}`,
        {
          method: 'PATCH',
          body: {
            title: title.trim(),
            path: path.trim(),
            isHomePage,
            seoTitle: seoTitle.trim(),
            seoDescription: seoDescription.trim(),
            seoMetaJson: {
              title: seoTitle.trim(),
              description: seoDescription.trim(),
              keywords: keywords.trim(),
            },
          },
        },
      );

      toast(res?.message || 'Paramètres de page enregistrés.', 'success');
      if (res?.project) {
        onPageUpdated(res.project);
      }
      onClose();
    } catch {
      toast('Erreur lors de la sauvegarde des paramètres.', 'error');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Paramètres & Référencement (SEO)</h3>
              <p className="text-xs text-slate-500">
                Configurez l'adresse URL et l'indexation de la page
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Titre de la Page</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Chemin URL (Slug)</label>
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
              <span className="text-slate-400 mr-1">/</span>
              <input
                type="text"
                value={path.replace(/^\//, '')}
                onChange={(e) => setPath('/' + e.target.value.replace(/^\//, ''))}
                className="w-full bg-transparent text-slate-900 focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <h4 className="text-xs font-bold text-teal-800 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5 text-teal-600" />
              Métadonnées Référencement (Google & Partages)
            </h4>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Balise Title SEO
                </label>
                <input
                  type="text"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder={`${title} • Nom du site`}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Meta Description
                </label>
                <textarea
                  rows={2}
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  placeholder="Description affichée sur Google (150-160 caractères recommandés)"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mots-clés (Keywords)
                </label>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="saas, crm, afrique, vente, formation"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}
            Enregistrer les modifications
          </button>
        </div>
      </div>
    </div>
  );
}
