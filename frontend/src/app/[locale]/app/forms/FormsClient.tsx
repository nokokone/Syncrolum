'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import { LayoutGrid, Plus, Trash2, ExternalLink, Copy, Check } from 'lucide-react';

type FormField = {
  id: string;
  type: 'text' | 'email' | 'phone' | 'textarea';
  label: string;
  required?: boolean;
  placeholder?: string;
};
type FormItem = {
  id: string;
  slug: string;
  name: string;
  isPublished: boolean;
  fields: FormField[];
  thankYouText: string | null;
  _count: { submissions: number };
  createdAt: string;
};

export function FormsClient() {
  const [items, setItems] = useState<FormItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [deleting, setDeleting] = useState<FormItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: FormItem[] }>('/api/syncrolum/forms');
      setItems(data.items);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/forms/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      void load();
    } catch {
      /* silent */
    }
  }

  async function togglePublish(f: FormItem) {
    setItems((xs) => xs.map((x) => (x.id === f.id ? { ...x, isPublished: !f.isPublished } : x)));
    try {
      await api(`/api/syncrolum/forms/${f.id}`, {
        method: 'PATCH',
        body: { isPublished: !f.isPublished },
      });
    } catch {
      setItems((xs) => xs.map((x) => (x.id === f.id ? { ...x, isPublished: f.isPublished } : x)));
    }
  }

  function copyLink(f: FormItem) {
    const url = `${window.location.origin}/f/${f.slug}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(f.id);
      setTimeout(() => setCopiedId(null), 1500);
    });
  }

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Formulaires</h1>
          <p className="mt-1 text-sm text-ink-600">
            Créez des formulaires de capture pour vos campagnes.
          </p>
        </div>
        <button type="button" onClick={() => setShowForm(true)} className="btn btn-primary">
          <Plus className="h-4 w-4" />
          Nouveau formulaire
        </button>
      </div>

      {loading ? (
        <div className="card mt-6 p-12 text-center text-ink-500">Chargement…</div>
      ) : items.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <LayoutGrid className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-ink-900">Aucun formulaire</h2>
          <p className="mt-2 text-sm text-ink-600">Créez-en un pour collecter des leads.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((f) => (
            <div key={f.id} className="card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-ink-900">{f.name}</p>
                  <p className="mt-0.5 text-xs text-ink-500">
                    {f.fields.length} champ(s) · {f._count.submissions} soumission(s)
                  </p>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={f.isPublished}
                    onChange={() => togglePublish(f)}
                  />
                  <div className="h-5 w-9 rounded-full bg-ink-200 after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all peer-checked:bg-brand-600 peer-checked:after:translate-x-4" />
                </label>
              </div>
              <div className="mt-4 flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => copyLink(f)}
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-md border border-ink-200 px-2 py-1.5 font-medium text-ink-700 hover:bg-ink-50"
                >
                  {copiedId === f.id ? (
                    <>
                      <Check className="h-3 w-3" />
                      Copié
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Lien public
                    </>
                  )}
                </button>
                <a
                  href={`/f/${f.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1 rounded-md border border-ink-200 px-2 py-1.5 font-medium text-ink-700 hover:bg-ink-50"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setDeleting(f)}
                  className="inline-flex items-center justify-center rounded-md border border-ink-200 px-2 py-1.5 text-ink-500 hover:border-danger hover:bg-danger/10 hover:text-danger"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <NewFormModal
        open={showForm}
        onClose={() => setShowForm(false)}
        onSaved={() => {
          setShowForm(false);
          void load();
        }}
      />
      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting?.name || 'ce formulaire'}
      />
    </div>
  );
}

function NewFormModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<FormField[]>([
    { id: 'firstName', type: 'text', label: 'Prénom', required: true },
    { id: 'lastName', type: 'text', label: 'Nom', required: false },
    { id: 'email', type: 'email', label: 'Email', required: true },
    { id: 'message', type: 'textarea', label: 'Message', required: false },
  ]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const payload = {
      name: String(f.get('name') || '').trim(),
      fields,
      thankYouText: String(f.get('thankYouText') || '').trim() || null,
      isPublished: false,
    };
    try {
      await api('/api/syncrolum/forms', { method: 'POST', body: payload });
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? `Erreur: ${err.code}` : 'Une erreur est survenue.');
      setSaving(false);
    }
  }

  function updateField(i: number, patch: Partial<FormField>) {
    setFields((xs) => xs.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
  }
  function removeField(i: number) {
    setFields((xs) => xs.filter((_, idx) => idx !== i));
  }
  function addField() {
    setFields((xs) => [...xs, { id: `field_${Date.now()}`, type: 'text', label: 'Nouveau champ' }]);
  }

  return (
    <Modal open={open} onClose={onClose} title="Nouveau formulaire" maxWidth="xl">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Nom du formulaire *</label>
          <input required name="name" placeholder="Ex. Demande de démo" className="input" />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-ink-800">Champs</label>
            <button type="button" onClick={addField} className="btn btn-ghost text-xs">
              <Plus className="h-3 w-3" /> Ajouter un champ
            </button>
          </div>
          <ul className="mt-2 space-y-2">
            {fields.map((field, i) => (
              <li key={i} className="rounded-lg border border-ink-200 bg-ink-50/40 p-3">
                <div className="grid gap-2 sm:grid-cols-[2fr_1fr_auto_auto]">
                  <input
                    value={field.label}
                    onChange={(e) => updateField(i, { label: e.target.value })}
                    placeholder="Libellé"
                    className="input"
                  />
                  <select
                    value={field.type}
                    onChange={(e) => updateField(i, { type: e.target.value as FormField['type'] })}
                    className="input"
                  >
                    <option value="text">Texte</option>
                    <option value="email">Email</option>
                    <option value="phone">Téléphone</option>
                    <option value="textarea">Zone de texte</option>
                  </select>
                  <label className="inline-flex items-center gap-1 text-xs text-ink-700">
                    <input
                      type="checkbox"
                      checked={!!field.required}
                      onChange={(e) => updateField(i, { required: e.target.checked })}
                    />
                    Obligatoire
                  </label>
                  <button
                    type="button"
                    onClick={() => removeField(i)}
                    className="rounded p-1 text-ink-500 hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">
            Message de confirmation
          </label>
          <textarea
            name="thankYouText"
            rows={2}
            placeholder="Merci ! Nous vous recontactons sous 24h."
            className="input resize-y"
          />
        </div>

        {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? 'Création…' : 'Créer le formulaire'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
