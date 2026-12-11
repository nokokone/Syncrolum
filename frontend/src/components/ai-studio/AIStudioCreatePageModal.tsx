'use client';

import { useState } from 'react';
import { Plus, Globe, X, Check, Loader2 } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';

export function AIStudioCreatePageModal({
  open,
  onClose,
  projectId,
  onPageCreated,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
  onPageCreated: (newPage: any, updatedProject: any) => void;
}) {
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [path, setPath] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!open) return null;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    try {
      const slug = title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      const effectivePath = path.trim() || `/${slug}`;

      const res = await api<{
        success: boolean;
        message: string;
        page: any;
        project: any;
      }>(`/api/syncrolum/ai-studio/projects/${projectId}/pages`, {
        method: 'POST',
        body: {
          title: title.trim(),
          path: effectivePath,
          slug,
        },
      });

      toast(res?.message || 'Page créée avec succès !', 'success');
      if (res?.page && res?.project) {
        onPageCreated(res.page, res.project);
      }
      setTitle('');
      setPath('');
      onClose();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la création de la page.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <Plus className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Ajouter une Nouvelle Page</h3>
              <p className="text-xs text-slate-500">
                Créez une page supplémentaire pour votre projet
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

        {/* Form */}
        <form onSubmit={handleCreate}>
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Titre de la Page <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder="Ex : Nos Témoignages, À Propos, FAQ..."
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!path || path.startsWith('/')) {
                    const slug = e.target.value
                      .toLowerCase()
                      .normalize('NFD')
                      .replace(/[\u0300-\u036f]/g, '')
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/(^-|-$)/g, '');
                    setPath(`/${slug}`);
                  }
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Chemin URL (Path)
              </label>
              <input
                type="text"
                placeholder="/a-propos"
                value={path}
                onChange={(e) => setPath(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 font-mono focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Exemple : /a-propos, /tarifs, /contact
              </p>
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
              type="submit"
              disabled={isSubmitting || !title.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Créer la Page
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
