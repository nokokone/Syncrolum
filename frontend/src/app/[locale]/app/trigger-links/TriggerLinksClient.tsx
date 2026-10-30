'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import {
  Link2,
  Plus,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  BarChart3,
  Users,
  Power,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

type Link = {
  id: string;
  slug: string;
  name: string;
  destinationUrl: string;
  description: string | null;
  isActive: boolean;
  totalClicks: number;
  uniqueClicks: number;
  createdAt: string;
};

type Toast = { kind: 'success' | 'error'; text: string } | null;

export function TriggerLinksClient() {
  const [items, setItems] = useState<Link[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Link | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{
    name: string;
    destinationUrl: string;
    description: string;
    slug: string;
  }>({ name: '', destinationUrl: '', description: '', slug: '' });

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3500);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: Link[] }>('/api/syncrolum/trigger-links');
      setItems(data.items);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  function publicUrl(l: Link): string {
    return `${origin}/l/${l.slug}`;
  }

  async function copyUrl(l: Link) {
    try {
      await navigator.clipboard.writeText(publicUrl(l));
      setCopiedId(l.id);
      window.setTimeout(() => setCopiedId((id) => (id === l.id ? null : id)), 1600);
    } catch {
      /* silent */
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      let destinationUrl = draft.destinationUrl.trim();
      if (destinationUrl && !/^https?:\/\//i.test(destinationUrl)) {
        destinationUrl = `https://${destinationUrl}`;
      }
      await api('/api/syncrolum/trigger-links', {
        method: 'POST',
        body: {
          name: draft.name.trim(),
          destinationUrl,
          ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
          ...(draft.slug.trim() ? { slug: draft.slug.trim() } : {}),
        },
      });
      setShowNew(false);
      setDraft({ name: '', destinationUrl: '', description: '', slug: '' });
      flash({ kind: 'success', text: 'Lien créé.' });
      void load();
    } catch (err) {
      let msg = 'Création impossible.';
      if (err instanceof ApiError && err.code === 'VALIDATION_FAILED') {
        msg = 'URL de destination invalide.';
      }
      flash({ kind: 'error', text: msg });
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/trigger-links/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      flash({ kind: 'success', text: 'Lien supprimé.' });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Suppression impossible.' });
    }
  }

  async function toggleActive(l: Link) {
    setItems((xs) => xs.map((x) => (x.id === l.id ? { ...x, isActive: !l.isActive } : x)));
    try {
      await api(`/api/syncrolum/trigger-links/${l.id}`, {
        method: 'PATCH',
        body: { isActive: !l.isActive },
      });
    } catch {
      void load();
    }
  }

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
              <Link2 className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold text-ink-900">Trigger Links</h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-ink-600">
            Des URL courtes trackées. Chaque clic est enregistré, incrémente les stats et peut
            déclencher une automatisation (trigger <code>LINK_CLICKED</code>). Ajoutez{' '}
            <code>?c=&lt;contactId&gt;</code> au lien pour attribuer le clic à un contact.
          </p>
        </div>
        <button type="button" onClick={() => setShowNew(true)} className="btn btn-primary">
          <Plus className="h-4 w-4" />
          Nouveau lien
        </button>
      </div>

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
        <div className="mt-10 rounded-xl border border-dashed border-ink-300 bg-ink-50 p-10 text-center">
          <Link2 className="mx-auto h-10 w-10 text-ink-400" />
          <p className="mt-4 text-sm font-medium text-ink-900">Aucun trigger link</p>
          <p className="mt-1 text-sm text-ink-600">
            Créez-en un pour transformer n'importe quelle URL en lien tracké.
          </p>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl border border-ink-200">
          <table className="w-full text-left">
            <thead className="bg-ink-50 text-xs font-semibold uppercase tracking-wider text-ink-500">
              <tr>
                <th className="px-5 py-3">Nom</th>
                <th className="px-5 py-3">URL courte</th>
                <th className="px-5 py-3">Destination</th>
                <th className="px-5 py-3 text-right">Clics</th>
                <th className="px-5 py-3 text-right">Uniques</th>
                <th className="px-5 py-3">État</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100 text-sm">
              {items.map((l) => (
                <tr key={l.id} className="hover:bg-ink-50/60">
                  <td className="px-5 py-3">
                    <p className="font-medium text-ink-900">{l.name}</p>
                    {l.description && (
                      <p className="mt-0.5 text-xs text-ink-500">{l.description}</p>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-1">
                      <code className="truncate text-xs text-brand-700">/l/{l.slug}</code>
                      <button
                        type="button"
                        onClick={() => copyUrl(l)}
                        className="rounded-md p-1 text-ink-400 hover:bg-ink-100 hover:text-ink-900"
                        title="Copier l'URL"
                      >
                        {copiedId === l.id ? (
                          <Check className="h-3.5 w-3.5 text-success" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <a
                      href={l.destinationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-[260px] items-center gap-1 truncate text-xs text-ink-500 hover:text-brand-700 hover:underline"
                      title={l.destinationUrl}
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      {l.destinationUrl.replace(/^https?:\/\//, '')}
                    </a>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span className="inline-flex items-center gap-1 text-ink-800">
                      <BarChart3 className="h-3.5 w-3.5 text-ink-400" />
                      {l.totalClicks}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span className="inline-flex items-center gap-1 text-ink-700">
                      <Users className="h-3.5 w-3.5 text-ink-400" />
                      {l.uniqueClicks}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(l)}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                        l.isActive
                          ? 'bg-success/10 text-success hover:bg-success/20'
                          : 'bg-ink-100 text-ink-500 hover:bg-ink-200'
                      }`}
                    >
                      <Power className="h-3 w-3" />
                      {l.isActive ? 'Actif' : 'Inactif'}
                    </button>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setDeleting(l)}
                      className="rounded p-1.5 text-ink-400 hover:bg-danger/10 hover:text-danger"
                      aria-label="Supprimer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showNew} onClose={() => setShowNew(false)} title="Nouveau trigger link">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Nom interne</label>
            <input
              required
              type="text"
              className="input"
              value={draft.name}
              onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              maxLength={120}
              placeholder="Lien newsletter décembre"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              URL de destination
            </label>
            <input
              required
              type="url"
              className="input"
              value={draft.destinationUrl}
              onChange={(e) => setDraft((d) => ({ ...d, destinationUrl: e.target.value }))}
              placeholder="https://exemple.com/offre-noel"
              maxLength={2000}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Slug personnalisé (optionnel)
            </label>
            <input
              type="text"
              className="input"
              value={draft.slug}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                }))
              }
              placeholder="noel-2026"
              maxLength={32}
            />
            <p className="mt-1 text-xs text-ink-500">
              Laissez vide pour un slug généré à partir du nom.
            </p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Description interne (optionnel)
            </label>
            <input
              type="text"
              className="input"
              value={draft.description}
              onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
              placeholder="Campagne email de décembre"
              maxLength={400}
            />
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShowNew(false)}
              className="btn btn-secondary flex-1"
            >
              Annuler
            </button>
            <button type="submit" disabled={creating} className="btn btn-primary flex-1">
              {creating ? 'Création…' : 'Créer le lien'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting?.name ?? ''}
      />
    </div>
  );
}
