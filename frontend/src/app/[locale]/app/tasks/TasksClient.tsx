'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import { CheckSquare, Plus, Trash2, Pencil, Check } from 'lucide-react';

type Task = {
  id: string;
  title: string;
  description: string | null;
  status: 'TODO' | 'DONE' | 'CANCELLED';
  priority: 'LOW' | 'NORMAL' | 'HIGH';
  dueAt: string | null;
  contactId: string | null;
  contact: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    company: string | null;
  } | null;
  createdAt: string;
};
type Contact = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  company: string | null;
};

const PRIORITY_COLORS: Record<string, string> = {
  LOW: 'bg-ink-100 text-ink-700',
  NORMAL: 'bg-brand-50 text-brand-700',
  HIGH: 'bg-danger/10 text-danger',
};

export function TasksClient() {
  const [items, setItems] = useState<Task[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'TODO' | 'DONE' | 'ALL'>('TODO');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [t, c] = await Promise.all([
        api<{ items: Task[] }>('/api/syncrolum/tasks'),
        api<{ items: Contact[] }>('/api/syncrolum/contacts?limit=200'),
      ]);
      setItems(t.items);
      setContacts(c.items);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggle(t: Task) {
    const newStatus = t.status === 'DONE' ? 'TODO' : 'DONE';
    setItems((xs) => xs.map((x) => (x.id === t.id ? { ...x, status: newStatus } : x)));
    try {
      await api(`/api/syncrolum/tasks/${t.id}`, { method: 'PATCH', body: { status: newStatus } });
    } catch {
      setItems((xs) => xs.map((x) => (x.id === t.id ? { ...x, status: t.status } : x)));
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/tasks/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      void load();
    } catch {
      /* silent */
    }
  }

  const filtered = (Array.isArray(items) ? items : []).filter((t) =>
    filter === 'ALL' ? true : t.status === filter,
  );

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Tâches</h1>
          <p className="mt-1 text-sm text-ink-600">
            Suivez vos relances et rappels sans en oublier.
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
          Nouvelle tâche
        </button>
      </div>

      <div className="mt-5 inline-flex gap-1 rounded-full border border-ink-200 bg-white p-0.5 text-sm">
        {(['TODO', 'DONE', 'ALL'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1 font-medium transition-colors ${
              filter === f ? 'bg-ink-900 text-white' : 'text-ink-600 hover:text-ink-900'
            }`}
          >
            {f === 'TODO' ? 'À faire' : f === 'DONE' ? 'Terminées' : 'Toutes'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card mt-6 p-12 text-center text-ink-500">Chargement…</div>
      ) : filtered.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <CheckSquare className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-ink-900">Aucune tâche</h2>
          <p className="mt-2 text-sm text-ink-600">
            {filter === 'TODO'
              ? 'Vous êtes à jour ! Ajoutez-en une pour planifier la suite.'
              : filter === 'DONE'
                ? 'Aucune tâche terminée pour le moment.'
                : "Aucune tâche n'a encore été créée."}
          </p>
        </div>
      ) : (
        <ul className="mt-6 space-y-2">
          {filtered.map((t) => (
            <li
              key={t.id}
              className="card group flex items-start gap-3 p-4 transition hover:border-brand-200"
            >
              <button
                type="button"
                onClick={() => toggle(t)}
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 ${
                  t.status === 'DONE'
                    ? 'border-success bg-success text-white'
                    : 'border-ink-300 hover:border-brand-500'
                }`}
                aria-label={t.status === 'DONE' ? 'Marquer à faire' : 'Marquer terminé'}
              >
                {t.status === 'DONE' && <Check className="h-3 w-3" />}
              </button>
              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-medium ${
                    t.status === 'DONE' ? 'text-ink-400 line-through' : 'text-ink-900'
                  }`}
                >
                  {t.title}
                </p>
                {t.description && <p className="mt-0.5 text-xs text-ink-500">{t.description}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 font-medium ${PRIORITY_COLORS[t.priority]}`}
                  >
                    {t.priority}
                  </span>
                  {t.dueAt && (
                    <span className="text-ink-500">
                      Échéance : {new Date(t.dueAt).toLocaleDateString('fr-FR')}
                    </span>
                  )}
                  {t.contact && (
                    <span className="text-ink-500">
                      Contact :{' '}
                      {[t.contact.firstName, t.contact.lastName].filter(Boolean).join(' ') ||
                        t.contact.company ||
                        '—'}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(t);
                    setShowForm(true);
                  }}
                  className="rounded p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                  aria-label="Éditer"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(t)}
                  className="rounded p-1.5 text-ink-500 hover:bg-danger/10 hover:text-danger"
                  aria-label="Supprimer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <TaskForm
        open={showForm}
        onClose={() => setShowForm(false)}
        task={editing}
        contacts={contacts}
        onSaved={() => {
          setShowForm(false);
          void load();
        }}
      />
      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting?.title || 'cette tâche'}
      />
    </div>
  );
}

function TaskForm({
  open,
  onClose,
  task,
  contacts,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  task: Task | null;
  contacts: Contact[];
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const dueStr = String(f.get('dueAt') || '').trim();
    const payload = {
      title: String(f.get('title') || '').trim(),
      description: String(f.get('description') || '').trim() || null,
      dueAt: dueStr ? new Date(dueStr).toISOString() : null,
      priority: String(f.get('priority') || 'NORMAL') as Task['priority'],
      contactId: String(f.get('contactId') || '') || null,
    };
    try {
      if (task) {
        await api(`/api/syncrolum/tasks/${task.id}`, { method: 'PATCH', body: payload });
      } else {
        await api('/api/syncrolum/tasks', { method: 'POST', body: payload });
      }
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? `Erreur: ${err.code}` : 'Une erreur est survenue.');
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? 'Modifier la tâche' : 'Nouvelle tâche'}
      maxWidth="lg"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Titre *</label>
          <input required name="title" defaultValue={task?.title ?? ''} className="input" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Description</label>
          <textarea
            name="description"
            rows={3}
            defaultValue={task?.description ?? ''}
            className="input resize-y"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Échéance</label>
            <input
              type="datetime-local"
              name="dueAt"
              defaultValue={task?.dueAt ? new Date(task.dueAt).toISOString().slice(0, 16) : ''}
              className="input"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Priorité</label>
            <select name="priority" defaultValue={task?.priority ?? 'NORMAL'} className="input">
              <option value="LOW">Basse</option>
              <option value="NORMAL">Normale</option>
              <option value="HIGH">Haute</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Contact lié</label>
            <select name="contactId" defaultValue={task?.contactId ?? ''} className="input">
              <option value="">— aucun —</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {[c.firstName, c.lastName].filter(Boolean).join(' ') ||
                    c.company ||
                    c.id.slice(0, 8)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? 'Enregistrement…' : task ? 'Mettre à jour' : 'Créer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
