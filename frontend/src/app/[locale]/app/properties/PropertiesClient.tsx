'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import {
  Home,
  Plus,
  Trash2,
  Type,
  Hash,
  Calendar,
  Link as LinkIcon,
  List,
  ArrowUp,
  ArrowDown,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

type FieldType = 'text' | 'number' | 'date' | 'url' | 'select';

type CustomField = {
  id: string;
  slug: string;
  label: string;
  type: FieldType;
  options: string[] | null;
  requiredField: boolean;
  position: number;
};

type Toast = { kind: 'success' | 'error'; text: string } | null;

const TYPE_META: Record<
  FieldType,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  text: { label: 'Texte', icon: Type },
  number: { label: 'Nombre', icon: Hash },
  date: { label: 'Date', icon: Calendar },
  url: { label: 'Lien URL', icon: LinkIcon },
  select: { label: 'Liste de choix', icon: List },
};

export function PropertiesClient() {
  const [items, setItems] = useState<CustomField[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<Toast>(null);
  const [showNew, setShowNew] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<CustomField | null>(null);
  const [draft, setDraft] = useState<{
    label: string;
    type: FieldType;
    options: string;
    requiredField: boolean;
  }>({ label: '', type: 'text', options: '', requiredField: false });

  function flash(t: Toast) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 3500);
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: CustomField[] }>('/api/syncrolum/custom-fields');
      setItems(data.items);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const options =
        draft.type === 'select'
          ? draft.options
              .split('\n')
              .map((o) => o.trim())
              .filter(Boolean)
          : undefined;
      if (draft.type === 'select' && (!options || options.length === 0)) {
        flash({ kind: 'error', text: 'Au moins une option pour une liste.' });
        setCreating(false);
        return;
      }
      await api('/api/syncrolum/custom-fields', {
        method: 'POST',
        body: {
          label: draft.label,
          type: draft.type,
          requiredField: draft.requiredField,
          ...(options ? { options } : {}),
        },
      });
      setShowNew(false);
      setDraft({ label: '', type: 'text', options: '', requiredField: false });
      flash({ kind: 'success', text: 'Champ créé.' });
      void load();
    } catch (err) {
      const code = err instanceof ApiError ? err.code : '';
      flash({
        kind: 'error',
        text: code === 'OPTIONS_REQUIRED_FOR_SELECT' ? 'Options requises.' : 'Création impossible.',
      });
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/custom-fields/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      flash({ kind: 'success', text: 'Champ supprimé.' });
      void load();
    } catch {
      flash({ kind: 'error', text: 'Suppression impossible.' });
    }
  }

  async function move(field: CustomField, dir: -1 | 1) {
    const sorted = [...items].sort((a, b) => a.position - b.position);
    const idx = sorted.findIndex((f) => f.id === field.id);
    const other = sorted[idx + dir];
    if (!other) return;
    // Swap positions optimistically.
    setItems((xs) =>
      xs.map((x) => {
        if (x.id === field.id) return { ...x, position: other.position };
        if (x.id === other.id) return { ...x, position: field.position };
        return x;
      }),
    );
    try {
      await Promise.all([
        api(`/api/syncrolum/custom-fields/${field.id}`, {
          method: 'PATCH',
          body: { position: other.position },
        }),
        api(`/api/syncrolum/custom-fields/${other.id}`, {
          method: 'PATCH',
          body: { position: field.position },
        }),
      ]);
    } catch {
      void load();
    }
  }

  async function toggleRequired(field: CustomField) {
    const next = !field.requiredField;
    setItems((xs) => xs.map((x) => (x.id === field.id ? { ...x, requiredField: next } : x)));
    try {
      await api(`/api/syncrolum/custom-fields/${field.id}`, {
        method: 'PATCH',
        body: { requiredField: next },
      });
    } catch {
      void load();
    }
  }

  const sorted = [...items].sort((a, b) => a.position - b.position);

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
              <Home className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold text-ink-900">Propriétés personnalisées</h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-ink-600">
            Ajoutez vos propres champs sur les Contacts (statut KYC, préférences, source, …). Les
            valeurs se saisissent depuis la fiche de chaque contact.
          </p>
        </div>
        <button type="button" onClick={() => setShowNew(true)} className="btn btn-primary">
          <Plus className="h-4 w-4" />
          Nouveau champ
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
      ) : sorted.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-ink-300 bg-ink-50 p-10 text-center">
          <Home className="mx-auto h-10 w-10 text-ink-400" />
          <p className="mt-4 text-sm font-medium text-ink-900">
            Aucune propriété personnalisée pour l'instant
          </p>
          <p className="mt-1 text-sm text-ink-600">
            Créez votre premier champ pour enrichir vos fiches contact.
          </p>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-ink-200 overflow-hidden rounded-xl border border-ink-200 bg-white">
          {sorted.map((f, i) => {
            const Icon = TYPE_META[f.type].icon;
            return (
              <li key={f.id} className="flex items-center gap-3 px-4 py-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-ink-100 text-ink-700">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink-900">{f.label}</p>
                  <p className="truncate text-xs text-ink-500">
                    <code>{f.slug}</code> · {TYPE_META[f.type].label}
                    {f.type === 'select' && f.options && ` · ${f.options.length} options`}
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs text-ink-600">
                  <input
                    type="checkbox"
                    checked={f.requiredField}
                    onChange={() => toggleRequired(f)}
                    className="h-3.5 w-3.5"
                  />
                  Requis
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => move(f, -1)}
                    disabled={i === 0}
                    className="rounded-md p-1 text-ink-400 hover:bg-ink-100 hover:text-ink-900 disabled:opacity-30"
                    aria-label="Monter"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(f, 1)}
                    disabled={i === sorted.length - 1}
                    className="rounded-md p-1 text-ink-400 hover:bg-ink-100 hover:text-ink-900 disabled:opacity-30"
                    aria-label="Descendre"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(f)}
                    className="rounded-md p-1 text-ink-400 hover:bg-danger/10 hover:text-danger"
                    aria-label="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={showNew} onClose={() => setShowNew(false)} title="Nouveau champ personnalisé">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Libellé</label>
            <input
              required
              type="text"
              className="input"
              value={draft.label}
              onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))}
              maxLength={120}
              placeholder="Numéro TVA, Statut KYC, Référent interne…"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Type de champ</label>
            <div className="grid gap-2 sm:grid-cols-5">
              {(Object.keys(TYPE_META) as FieldType[]).map((t) => {
                const Icon = TYPE_META[t].icon;
                const sel = draft.type === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, type: t }))}
                    className={`flex flex-col items-center gap-1 rounded-lg border p-2 text-xs transition ${
                      sel
                        ? 'border-brand-500 bg-brand-50/40 text-brand-700'
                        : 'border-ink-200 bg-white text-ink-700 hover:border-ink-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{TYPE_META[t].label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          {draft.type === 'select' && (
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">
                Options (une par ligne)
              </label>
              <textarea
                className="input"
                rows={4}
                value={draft.options}
                onChange={(e) => setDraft((d) => ({ ...d, options: e.target.value }))}
                placeholder="Prospect froid&#10;Prospect chaud&#10;Client&#10;Perdu"
              />
            </div>
          )}
          <label className="flex items-center gap-2 text-sm text-ink-700">
            <input
              type="checkbox"
              checked={draft.requiredField}
              onChange={(e) => setDraft((d) => ({ ...d, requiredField: e.target.checked }))}
            />
            Marquer comme requis (indicatif, non bloquant côté serveur)
          </label>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShowNew(false)}
              className="btn btn-secondary flex-1"
            >
              Annuler
            </button>
            <button type="submit" disabled={creating} className="btn btn-primary flex-1">
              {creating ? 'Création…' : 'Créer le champ'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting?.label ?? ''}
      />
    </div>
  );
}
