'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { ConfirmDelete } from '@/components/ui/Modal';
import {
  Image as ImageIcon,
  Upload,
  Trash2,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

type Upload = {
  id: string;
  key: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
};

type Toast = { kind: 'success' | 'error'; text: string } | null;

export function MediaClient({ cloudName }: { cloudName: string }) {
  const [items, setItems] = useState<Upload[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<Upload | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const configured = cloudName.length > 0;

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3500);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: Upload[] }>('/api/syncrolum/uploads');
      setItems(data.items);
    } catch {
      /* silent — show empty state */
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const csrf =
        typeof window !== 'undefined'
          ? (localStorage.getItem(`${process.env.NEXT_PUBLIC_COOKIE_PREFIX || 'syncrolum'}-csrf`) ??
            '')
          : '';
      const res = await fetch('/api/upload', {
        method: 'POST',
        credentials: 'include',
        headers: csrf ? { 'x-csrf-token': csrf } : {},
        body: form,
      });
      if (!res.ok) {
        const payload = (await res
          .clone()
          .json()
          .catch(() => ({}))) as { error?: string };
        let msg = 'Upload refusé.';
        if (payload.error === 'FILE_TOO_LARGE') msg = 'Fichier trop volumineux.';
        else if (payload.error === 'INVALID_MIME') msg = 'Type de fichier non autorisé.';
        else if (payload.error === 'MAGIC_BYTE_MISMATCH')
          msg = 'Contenu ne correspond pas au type.';
        else if (payload.error === 'STORAGE_NOT_CONFIGURED')
          msg = 'Stockage Cloudinary non configuré.';
        else if (res.status === 403) msg = 'Session expirée. Rechargez la page.';
        flash({ kind: 'error', text: msg });
      } else {
        flash({ kind: 'success', text: 'Fichier importé.' });
        void load();
      }
    } catch {
      flash({ kind: 'error', text: 'Upload impossible. Vérifiez votre connexion.' });
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/uploads/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      flash({ kind: 'success', text: 'Fichier supprimé.' });
      void load();
    } catch (err) {
      const msg =
        err instanceof ApiError && err.status === 404
          ? 'Fichier introuvable.'
          : 'Suppression impossible.';
      flash({ kind: 'error', text: msg });
    }
  }

  function urlFor(u: Upload): string {
    return `https://res.cloudinary.com/${cloudName}/image/upload/${u.key}`;
  }

  async function copyUrl(u: Upload) {
    try {
      await navigator.clipboard.writeText(urlFor(u));
      setCopiedId(u.id);
      window.setTimeout(() => setCopiedId((id) => (id === u.id ? null : id)), 1600);
    } catch {
      /* silent */
    }
  }

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Média</h1>
          <p className="mt-1 text-sm text-ink-600">
            Vos images et documents, hébergés sur Cloudinary. Copiez l'URL d'un fichier pour
            l'utiliser dans un bloc Hero, un email, ou un formulaire.
          </p>
        </div>
        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="file"
            className="sr-only"
            onChange={onFile}
            accept="image/*,application/pdf"
          />
          <button
            type="button"
            disabled={!configured || uploading}
            onClick={() => inputRef.current?.click()}
            className="btn btn-primary"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {uploading ? 'Import en cours…' : 'Importer un fichier'}
          </button>
        </div>
      </div>

      {!configured && (
        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Config requise :</strong> ajoutez vos clés Cloudinary dans Vercel pour activer les
          uploads. Variables : <code>CLOUDINARY_CLOUD_NAME</code>, <code>CLOUDINARY_API_KEY</code>,{' '}
          <code>CLOUDINARY_API_SECRET</code>.
        </div>
      )}

      {toast && (
        <div
          role="status"
          className={`mt-5 flex items-center gap-2 rounded-md px-3 py-2 text-sm ${
            toast.kind === 'success' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
          }`}
        >
          {toast.kind === 'success' ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          {toast.text}
        </div>
      )}

      {loading ? (
        <div className="mt-10 flex items-center justify-center text-ink-500">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <ImageIcon className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-ink-900">Médiathèque vide</h2>
          <p className="mt-2 max-w-md text-sm text-ink-600">
            Importez vos images, logos et PDF pour les réutiliser dans vos emails, formulaires et
            landing pages.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {items.map((u) => (
            <div key={u.id} className="card group relative overflow-hidden">
              <div className="aspect-square bg-ink-100">
                {u.mimeType.startsWith('image/') && cloudName ? (
                  <img
                    src={urlFor(u)}
                    alt={u.filename}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-ink-400">
                    <ImageIcon className="h-8 w-8" />
                  </div>
                )}
              </div>
              <div className="p-2">
                <p className="truncate text-xs font-medium text-ink-800" title={u.filename}>
                  {u.filename}
                </p>
                <p className="text-[10px] text-ink-500">{(u.sizeBytes / 1024).toFixed(0)} KB</p>
              </div>
              <div className="absolute inset-x-0 top-0 flex items-center justify-end gap-1 bg-gradient-to-b from-ink-900/60 to-transparent p-1.5 opacity-0 transition group-hover:opacity-100">
                <button
                  type="button"
                  onClick={() => copyUrl(u)}
                  title="Copier l'URL"
                  className="rounded-md bg-white/90 p-1 text-ink-700 hover:bg-white"
                >
                  {copiedId === u.id ? (
                    <Check className="h-3.5 w-3.5 text-success" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(u)}
                  title="Supprimer"
                  className="rounded-md bg-white/90 p-1 text-ink-700 hover:bg-white hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting?.filename ?? ''}
      />
    </div>
  );
}
