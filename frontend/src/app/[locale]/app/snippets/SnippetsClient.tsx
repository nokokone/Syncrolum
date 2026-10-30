'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import {
  Scissors,
  Plus,
  Trash2,
  Copy,
  Check,
  Pencil,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

type Snippet = {
  id: string;
  slug: string;
  name: string;
  body: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
};

type Toast = { kind: 'success' | 'error'; text: string } | null;

export function SnippetsClient() {
  const [items, setItems] = useState<Snippet[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Snippet | null>(null);
  const [deleting, setDeleting] = useState<Snippet | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3500);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: Snippet[] }>('/api/syncrolum/snippets');
      setItems(data.items);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function copyShortcode(s: Snippet) {
    try {
      await navigator.clipboard.writeText(`{{snippet:${s.slug}}}`);
      setCopiedId(s.id);
      window.setTimeout(() => setCopiedId((id) => (id === s.id ? null : id)), 1600);
    } catch {
      /* silent */
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/snippets/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      flash({ kind: 'success', text: 'Snippet supprimé.' });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Suppression impossible.' });
    }
  }

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
              <Scissors className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold text-ink-900">Snippets</h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-ink-600">
            Blocs de texte réutilisables (signatures, mentions légales, offres). Référencez-les dans
            vos emails et campagnes avec le shortcode{' '}
            <code className="rounded bg-ink-100 px-1.5 py-0.5 text-xs">{'{{snippet:<slug>}}'}</code>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="btn btn-primary"
        >
          <Plus className="h-4 w-4" />
          Nouveau snippet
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
          <Scissors className="mx-auto h-10 w-10 text-ink-400" />
          <p className="mt-4 text-sm font-medium text-ink-900">Aucun snippet</p>
          <p className="mt-1 text-sm text-ink-600">
            Créez un premier bloc à réutiliser dans vos communications.
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 lg:grid-cols-2">
          {items.map((s) => (
            <li key={s.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink-900">{s.name}</p>
                  <p className="mt-0.5 truncate text-xs text-ink-500">
                    <code>{`{{snippet:${s.slug}}}`}</code>
                  </p>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => copyShortcode(s)}
                    className="rounded p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                    title="Copier le shortcode"
                  >
                    {copiedId === s.id ? (
                      <Check className="h-4 w-4 text-success" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(s);
                      setShowForm(true);
                    }}
                    className="rounded p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(s)}
                    className="rounded p-1.5 text-ink-400 hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {s.description && <p className="mt-2 text-xs text-ink-500">{s.description}</p>}
              <pre className="mt-3 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg bg-ink-50 p-3 font-mono text-xs text-ink-700">
                {s.body}
              </pre>
            </li>
          ))}
        </ul>
      )}

      <SnippetForm
        open={showForm}
        onClose={() => setShowForm(false)}
        snippet={editing}
        onSaved={() => {
          setShowForm(false);
          flash({ kind: 'success', text: 'Snippet enregistré.' });
          void load();
        }}
      />
      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting?.name ?? ''}
      />
    </div>
  );
}

function SnippetForm({
  open,
  onClose,
  snippet,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  snippet: Snippet | null;
  onSaved: () => void;
}) {
  const [name, setName] = useState('');
  const [body, setBody] = useState('');
  const [description, setDescription] = useState('');
  const [slug, setSlug] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(snippet?.name ?? '');
      setBody(snippet?.body ?? '');
      setDescription(snippet?.description ?? '');
      setSlug(snippet?.slug ?? '');
    }
  }, [open, snippet]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (snippet) {
        await api(`/api/syncrolum/snippets/${snippet.id}`, {
          method: 'PATCH',
          body: {
            name: name.trim(),
            body: body.trim(),
            description: description.trim() || null,
          },
        });
      } else {
        await api('/api/syncrolum/snippets', {
          method: 'POST',
          body: {
            name: name.trim(),
            body: body.trim(),
            ...(description.trim() ? { description: description.trim() } : {}),
            ...(slug.trim() ? { slug: slug.trim() } : {}),
          },
        });
      }
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={snippet ? 'Modifier le snippet' : 'Nouveau snippet'}
      maxWidth="lg"
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Nom</label>
            <input
              required
              type="text"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
              placeholder="Signature email"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              Slug (optionnel, lettres/chiffres/_)
            </label>
            <input
              type="text"
              className="input"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              disabled={!!snippet}
              placeholder="signature_email"
              maxLength={48}
            />
            {snippet && (
              <p className="mt-1 text-xs text-ink-500">
                Le slug est verrouillé pour préserver les références existantes.
              </p>
            )}
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">
            Description (optionnel)
          </label>
          <input
            type="text"
            className="input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={400}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Contenu</label>
          <textarea
            required
            className="input font-mono text-sm"
            rows={10}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={20_000}
            placeholder="--&#10;Jean Dupont&#10;Fondateur de Mon Entreprise&#10;+221 ..."
          />
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
