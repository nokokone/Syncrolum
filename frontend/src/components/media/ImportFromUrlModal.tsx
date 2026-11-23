'use client';

import { useState } from 'react';
import { Link2, ArrowRight, X, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

interface ImportFromUrlModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (url: string, name?: string) => Promise<void>;
  targetFolderName?: string | null | undefined;
}

interface UrlPreviewData {
  url: string;
  mimeType: string;
  sizeBytes: number;
  suggestedName: string;
}

export function ImportFromUrlModal({
  isOpen,
  onClose,
  onSubmit,
  targetFolderName,
}: ImportFromUrlModalProps) {
  const [url, setUrl] = useState('');
  const [customName, setCustomName] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [preview, setPreview] = useState<UrlPreviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleAnalyze() {
    if (!url.trim()) {
      setError('Veuillez saisir une URL valide (HTTP ou HTTPS).');
      return;
    }
    setAnalyzing(true);
    setError(null);
    try {
      const res = await fetch('/api/syncrolum/media/upload-from-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim(), action: 'PREVIEW' }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Impossible d’analyser cette URL');
      }
      setPreview(data.preview);
      if (!customName) {
        setCustomName(data.preview.suggestedName);
      }
    } catch (err: any) {
      setError(err?.message || 'Erreur lors de l’analyse de l’URL');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setImporting(true);
    setError(null);
    try {
      await onSubmit(url.trim(), customName.trim() || undefined);
      setUrl('');
      setCustomName('');
      setPreview(null);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Erreur lors du téléchargement du fichier');
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Importer depuis une URL</h2>
              {targetFolderName && (
                <p className="text-xs text-slate-500">Destination : {targetFolderName}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleImport} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              URL du fichier *
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                autoFocus
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setPreview(null);
                  if (error) setError(null);
                }}
                placeholder="https://images.unsplash.com/photo-..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/20"
              />
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={analyzing || !url.trim()}
                title="Prévisualiser l'URL"
                className="inline-flex items-center justify-center rounded-xl bg-slate-100 px-3.5 py-2.5 text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition-colors disabled:opacity-50"
              >
                {analyzing ? (
                  <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
              </button>
            </div>
            {error && (
              <div className="mt-2 flex items-center gap-1.5 text-xs text-red-600 font-medium">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {preview && (
            <div className="rounded-xl border border-teal-100 bg-teal-50/40 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-teal-900">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> URL accessible
                </span>
                <span className="text-teal-700 font-mono text-[11px]">{preview.mimeType}</span>
              </div>
              {preview.mimeType.startsWith('image/') && (
                <div className="h-36 w-full rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center border border-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={preview.url}
                    alt="Aperçu distant"
                    className="h-full w-full object-contain"
                  />
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Nom du média (optionnel)
            </label>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Ex : Bannière Hero Accueil"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-800 placeholder-slate-400 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={importing}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={importing || !url.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-teal-700 transition-colors disabled:opacity-50"
            >
              {importing && <Loader2 className="h-4 w-4 animate-spin" />}
              Importer le média
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
